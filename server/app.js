import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  CONTACT_CONTENT,
  EVENTS_BOOK_PAGES,
  EXHIBITS_BY_PAGE,
  FAQ_ITEMS,
  HERO_CONTENT,
  HOME_CHAPTERS,
  MERCH_CONTENT,
  REGISTER_CONTENT,
  SITE_META,
} from '../src/data/content.js';
import { openDatabase } from './db.js';
import {
  RazorpayIntegrationError,
  getMissingRazorpayEnvVars,
  getRazorpayClient,
  getRazorpayConfig,
  verifyRazorpaySignature,
  withRazorpayRetry,
} from './razorpay.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function cleanText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function cleanMessage(value, maxLen = 2000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function makeCode(prefix) {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

/**
 * Builds the Express application with API routes, validation, SQLite persistence,
 * and optional production SPA static serving.
 */
export function createApp({ dbPath, serveStatic = true } = {}) {
  const app = express();
  const db = openDatabase(dbPath);

  const missingRpVars = getMissingRazorpayEnvVars();
  if (missingRpVars.length > 0) {
    console.warn(`[Razorpay] Missing environment variable(s): ${missingRpVars.join(', ')}`);
  }

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
    }
    return next(err);
  });

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      service: 'ignitia-api',
      edition: SITE_META.edition,
      dates: SITE_META.dates,
      venue: SITE_META.venue,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/content', (req, res) => {
    res.json({
      ok: true,
      meta: SITE_META,
      hero: HERO_CONTENT,
      chapters: HOME_CHAPTERS,
      bookPages: EVENTS_BOOK_PAGES,
      exhibits: EXHIBITS_BY_PAGE,
      faqs: FAQ_ITEMS,
      contact: CONTACT_CONTENT,
      register: REGISTER_CONTENT,
      merch: MERCH_CONTENT,
    });
  });

  app.get('/api/merch', (req, res) => {
    const stats = db.getMerchStats();
    res.json({
      ok: true,
      ...MERCH_CONTENT,
      stats,
    });
  });

  app.post('/api/merch/orders', (req, res) => {
    const body = req.body || {};
    const itemId = cleanText(body.itemId, 64);
    const size = cleanText(body.size, 10).toUpperCase();
    const buyerName = cleanText(body.name ?? body.buyerName, 120);
    const buyerEmail = cleanText(body.email ?? body.buyerEmail, 160).toLowerCase();
    const rawQty = Number(body.quantity ?? 1);
    const quantity = Number.isInteger(rawQty) && rawQty >= 1 && rawQty <= 5 ? rawQty : 1;

    const item = MERCH_CONTENT.items.find((entry) => entry.id === itemId);
    if (!item) {
      return res.status(400).json({ ok: false, error: 'Selected merchandise item was not found.' });
    }
    if (!MERCH_CONTENT.sizes.includes(size)) {
      return res.status(400).json({ ok: false, error: 'Please choose a valid garment size.' });
    }
    if (buyerName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Please enter your name (at least 2 characters).' });
    }
    if (!EMAIL_RE.test(buyerEmail)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    }

    try {
      const order = db.createMerchOrder({
        orderCode: makeCode('MERCH'),
        itemId: item.id,
        itemName: item.name,
        size,
        quantity,
        unitPrice: item.price,
        totalPrice: item.price * quantity,
        buyerName,
        buyerEmail,
      });

      return res.status(201).json({
        ok: true,
        message: `Reserved ${item.name} (${size}) for pickup at ${SITE_META.venue} on ${SITE_META.dates}.`,
        order: {
          ...order,
          venue: SITE_META.venue,
          dates: SITE_META.dates,
        },
      });
    } catch (err) {
      console.error('Merch order error:', err);
      return res.status(500).json({ ok: false, error: 'Could not reserve merchandise right now.' });
    }
  });

  app.post('/api/create-order', async (req, res) => {
    let client;
    let keyId;
    try {
      ({ client, keyId } = await getRazorpayClient());
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        ok: false,
        error: err.publicMessage || 'payment provider misconfigured',
      });
    }

    const body = req.body || {};
    const currency = cleanText(body.currency || 'INR', 8).toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid 3-letter ISO 4217 currency code.' });
    }

    const retryOrderCode = cleanText(body.orderCode, 40);
    if (retryOrderCode) {
      const existing = db.findMerchOrderByCode(retryOrderCode);
      if (!existing) {
        return res.status(404).json({ ok: false, error: 'Order not found.' });
      }
      if (existing.status === 'paid') {
        return res.status(409).json({ ok: false, error: 'Order is already paid.' });
      }
      if (existing.razorpayOrderId) {
        return res.status(200).json({
          ok: true,
          order_id: existing.razorpayOrderId,
          amount: Math.round(existing.totalPrice * 100),
          currency: existing.currency,
          key_id: keyId,
          internal_order_id: existing.orderCode,
        });
      }
    }

    const itemId = cleanText(body.itemId, 64);
    const size = cleanText(body.size, 10).toUpperCase();
    const buyerName = cleanText(body.name ?? body.buyerName, 120);
    const buyerEmail = cleanText(body.email ?? body.buyerEmail, 160).toLowerCase();
    const buyerPhone = cleanText(body.phone ?? body.buyerPhone, 24);
    const rawQty = Number(body.quantity ?? 1);

    const item = MERCH_CONTENT.items.find((entry) => entry.id === itemId);
    if (!item) {
      return res.status(400).json({ ok: false, error: 'Selected merchandise item was not found.' });
    }
    if (!MERCH_CONTENT.sizes.includes(size) || item.soldOut?.includes(size)) {
      return res.status(400).json({ ok: false, error: 'Please choose an available garment size.' });
    }
    if (buyerName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!EMAIL_RE.test(buyerEmail)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    }
    if (buyerPhone && !/^[+\d\s()-]{7,24}$/.test(buyerPhone)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid phone number.' });
    }
    if (!Number.isInteger(rawQty) || rawQty < 1 || rawQty > 5) {
      return res.status(400).json({ ok: false, error: 'Quantity must be an integer between 1 and 5.' });
    }

    // Compute amount strictly server-side in smallest currency unit (paise for INR)
    const amount = Math.round(item.price * rawQty * 100);
    if (!Number.isInteger(amount) || amount < 100) {
      return res.status(400).json({ ok: false, error: 'Order amount must be at least 100 subunits.' });
    }

    const orderCode = makeCode('MERCH');

    try {
      const rpOrder = await withRazorpayRetry(() =>
        client.orders.create({
          amount,
          currency,
          receipt: orderCode.slice(0, 40),
          notes: {
            order_id: orderCode,
          },
        })
      );

      if (!rpOrder || typeof rpOrder.id !== 'string' || !rpOrder.id) {
        console.error('[Razorpay] Response contract mismatch: missing order id.');
        return res.status(502).json({ ok: false, error: 'Invalid response from payment provider.' });
      }

      const internalOrder = db.createMerchOrder({
        orderCode,
        itemId: item.id,
        itemName: item.name,
        size,
        quantity: rawQty,
        unitPrice: item.price,
        totalPrice: item.price * rawQty,
        currency,
        buyerName,
        buyerEmail,
        buyerPhone,
        status: 'pending',
      });
      db.attachRazorpayOrderId(internalOrder.orderCode, rpOrder.id);

      return res.status(201).json({
        ok: true,
        order_id: rpOrder.id,
        amount: rpOrder.amount ?? amount,
        currency: rpOrder.currency ?? currency,
        key_id: keyId,
        internal_order_id: internalOrder.orderCode,
      });
    } catch (err) {
      if (err instanceof RazorpayIntegrationError) {
        return res.status(err.statusCode).json({ ok: false, error: err.publicMessage });
      }
      console.error('[Razorpay] Unexpected order creation failure:', err?.message || err);
      return res.status(500).json({ ok: false, error: 'Could not create payment order.' });
    }
  });

  app.post('/api/verify-payment', (req, res) => {
    let keySecret;
    try {
      ({ keySecret } = getRazorpayConfig());
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        ok: false,
        error: err.publicMessage || 'payment provider misconfigured',
      });
    }

    const body = req.body || {};
    const razorpay_payment_id =
      typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
    const razorpay_order_id =
      typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
    const razorpay_signature =
      typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return res.status(400).json({
        ok: false,
        error: 'Missing required payment verification fields.',
      });
    }

    // Validate signature BEFORE any already-paid short-circuit
    const valid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
      keySecret,
    });

    if (!valid) {
      return res.status(400).json({
        ok: false,
        error: 'Invalid payment signature.',
      });
    }

    const existing = db.findMerchOrderByRazorpayOrderId(razorpay_order_id);
    if (!existing) {
      return res.status(404).json({ ok: false, error: 'Order not found.' });
    }

    if (existing.status === 'paid') {
      return res.status(200).json({
        ok: true,
        alreadyPaid: true,
        message: 'Payment already verified.',
        order: {
          ...existing,
          venue: SITE_META.venue,
          dates: SITE_META.dates,
        },
      });
    }

    const paidOrder = db.markMerchOrderPaid(razorpay_order_id, razorpay_payment_id);
    return res.status(200).json({
      ok: true,
      message: `Payment verified for ${paidOrder.itemName} (${paidOrder.size}).`,
      order: {
        ...paidOrder,
        venue: SITE_META.venue,
        dates: SITE_META.dates,
      },
    });
  });

  app.get('/api/order-status/:order_id', async (req, res) => {
    let client;
    try {
      ({ client } = await getRazorpayClient());
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        ok: false,
        error: err.publicMessage || 'payment provider misconfigured',
      });
    }

    const orderId = cleanText(req.params.order_id, 64);
    if (!/^order_[A-Za-z0-9]+$/.test(orderId)) {
      return res.status(400).json({ ok: false, error: 'Invalid Razorpay order_id format.' });
    }

    try {
      const payments = await withRazorpayRetry(() => client.orders.fetchPayments(orderId));
      const localOrder = db.findMerchOrderByRazorpayOrderId(orderId);
      return res.status(200).json({
        ok: true,
        order_id: orderId,
        status: localOrder?.status || null,
        order: localOrder,
        payments: payments?.items || [],
      });
    } catch (err) {
      if (err instanceof RazorpayIntegrationError) {
        return res.status(err.statusCode).json({ ok: false, error: err.publicMessage });
      }
      console.error('[Razorpay] Order status lookup error:', err?.message || err);
      return res.status(500).json({ ok: false, error: 'Could not retrieve order payment status.' });
    }
  });

  app.get('/api/exhibits/:category', (req, res) => {
    const category = String(req.params.category || '').toLowerCase();
    const data = EXHIBITS_BY_PAGE[category];
    if (!data) {
      return res.status(404).json({ ok: false, error: 'Exhibit category not found.' });
    }
    return res.json({ ok: true, category, ...data });
  });

  app.get('/api/registrations/stats', (req, res) => {
    const stats = db.getRegistrationStats();
    res.json({
      ok: true,
      dates: SITE_META.dates,
      venue: SITE_META.venue,
      ...stats,
    });
  });

  app.get('/api/registrations/lookup', (req, res) => {
    const passCode = cleanText(req.query.passCode, 32);
    const email = cleanText(req.query.email, 160);
    if (!passCode || !EMAIL_RE.test(email)) {
      return res.status(400).json({
        ok: false,
        error: 'Provide both a valid pass code and email address.',
      });
    }

    const registration = db.findRegistration(passCode, email);
    if (!registration) {
      return res.status(404).json({
        ok: false,
        error: 'No matching registration found for that pass code and email.',
      });
    }

    return res.json({
      ok: true,
      registration: {
        ...registration,
        dates: SITE_META.dates,
        venue: SITE_META.venue,
        edition: SITE_META.edition,
      },
    });
  });

  app.post('/api/registrations', (req, res) => {
    const body = req.body || {};
    const name = cleanText(body.name, 120);
    const email = cleanText(body.email, 160).toLowerCase();
    const phone = cleanText(body.phone, 24);
    const track = cleanText(body.track, 60);
    const organization = cleanText(body.organization ?? body.org, 140);
    const notes = cleanMessage(body.notes, 500);
    const rawTeamSize = Number(body.teamSize ?? 1);
    const teamSize = Number.isInteger(rawTeamSize) && rawTeamSize >= 1 && rawTeamSize <= 6 ? rawTeamSize : 1;

    if (name.length < 2) {
      return res.status(400).json({ ok: false, error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    }
    if (!REGISTER_CONTENT.tracks.includes(track)) {
      return res.status(400).json({ ok: false, error: 'Please choose a valid festival track.' });
    }
    if (phone && !/^[+\d\s()-]{7,24}$/.test(phone)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid phone number.' });
    }

    try {
      const registration = db.createRegistration({
        passCode: makeCode('IGN-27F'),
        name,
        email,
        phone,
        track,
        organization,
        teamSize,
        notes,
      });

      return res.status(201).json({
        ok: true,
        message: `Pass confirmed for ${track} on ${SITE_META.dates} at ${SITE_META.venue}.`,
        registration: {
          ...registration,
          dates: SITE_META.dates,
          venue: SITE_META.venue,
          edition: SITE_META.edition,
        },
      });
    } catch (err) {
      if (String(err?.message || '').includes('UNIQUE constraint failed')) {
        return res.status(409).json({
          ok: false,
          error: `This email is already registered for ${track}. Use the pass lookup below to view your confirmation.`,
        });
      }
      console.error('Registration error:', err);
      return res.status(500).json({ ok: false, error: 'Could not save registration right now.' });
    }
  });

  app.post('/api/contact', (req, res) => {
    const body = req.body || {};
    const name = cleanText(body.name, 120);
    const email = cleanText(body.email, 160).toLowerCase();
    const subject = cleanText(body.subject, 140) || 'General Inquiry';
    const message = cleanMessage(body.message, 2000);

    if (name.length < 2) {
      return res.status(400).json({ ok: false, error: 'Please enter your name (at least 2 characters).' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ ok: false, error: 'Please enter a message of at least 10 characters.' });
    }

    try {
      const inquiry = db.createContactMessage({
        ticketId: makeCode('INQ'),
        name,
        email,
        subject,
        message,
      });

      return res.status(201).json({
        ok: true,
        message: `Message received by the ${SITE_META.venue} organizing desk.`,
        inquiry,
      });
    } catch (err) {
      console.error('Contact error:', err);
      return res.status(500).json({ ok: false, error: 'Could not submit your message right now.' });
    }
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  if (serveStatic) {
    const distDir = path.resolve('dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/^(?!\/api(?:\/|$)).*$/, (req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.locals.db = db;
  return app;
}
