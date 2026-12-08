import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './app.js';

async function startTestServer() {
  const app = createApp({ dbPath: ':memory:', serveStatic: false });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          app.locals.db?.close();
          resolve();
        });
      }),
  };
}

test('GET /api/health returns festival metadata', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.edition, 'IGNITIA: GOLDEN HOUR TO MIDNIGHT');
    assert.equal(body.dates, '27 Feb 2K27');
    assert.equal(body.venue, 'PSIT');
  } finally {
    await srv.close();
  }
});

test('GET /api/content has required copy and zero bracketed placeholders', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/content`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.chapters[0].description, 'Opening assemblies, keynote talks, and sunlit showcases at PSIT.');
    assert.equal(
      body.bookPages[0].subtitle,
      'Scroll or use arrow keys to turn each page from dusk to night.'
    );
    assert.equal(
      body.bookPages[2].description,
      'Collaborative design & prototyping round timed to the horizon.'
    );

    const strings = [];
    const collect = (val) => {
      if (typeof val === 'string') strings.push(val);
      else if (Array.isArray(val)) val.forEach(collect);
      else if (val && typeof val === 'object') Object.values(val).forEach(collect);
    };
    collect(body);
    assert.equal(
      strings.some((s) => /\[|\]/.test(s)),
      false,
      'Content strings must not contain bracketed placeholders'
    );
  } finally {
    await srv.close();
  }
});

test('POST /api/registrations validates, saves, prevents duplicates, and supports lookup/stats', async () => {
  const srv = await startTestServer();
  try {
    // Invalid input
    const badRes = await fetch(`${srv.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', track: 'Events Pass' }),
    });
    assert.equal(badRes.status, 400);

    // Valid registration
    const okRes = await fetch(`${srv.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ananya Verma',
        email: 'ananya@psit.ac.in',
        phone: '+91 9876543210',
        track: 'Hackathons',
        organization: 'PSIT Team Alpha',
        teamSize: 3,
      }),
    });
    assert.equal(okRes.status, 201);
    const created = await okRes.json();
    assert.equal(created.ok, true);
    assert.match(created.registration.passCode, /^IGN-27F-[0-9A-F]{6}$/);
    assert.equal(created.registration.venue, 'PSIT');
    assert.equal(created.registration.dates, '27 Feb 2K27');

    // Duplicate email + track rejected with 409
    const dupRes = await fetch(`${srv.baseUrl}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ananya Verma',
        email: 'ananya@psit.ac.in',
        track: 'Hackathons',
      }),
    });
    assert.equal(dupRes.status, 409);

    // Lookup pass
    const lookupRes = await fetch(
      `${srv.baseUrl}/api/registrations/lookup?passCode=${encodeURIComponent(
        created.registration.passCode
      )}&email=${encodeURIComponent('ananya@psit.ac.in')}`
    );
    assert.equal(lookupRes.status, 200);
    const found = await lookupRes.json();
    assert.equal(found.registration.name, 'Ananya Verma');
    assert.equal(found.registration.teamSize, 3);

    // Stats reflect count
    const statsRes = await fetch(`${srv.baseUrl}/api/registrations/stats`);
    assert.equal(statsRes.status, 200);
    const stats = await statsRes.json();
    assert.equal(stats.total, 1);
    assert.equal(stats.byTrack.Hackathons, 1);
  } finally {
    await srv.close();
  }
});

test('POST /api/contact validates and stores inquiries', async () => {
  const srv = await startTestServer();
  try {
    const badRes = await fetch(`${srv.baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Rohan', email: 'rohan@psit.ac.in', message: 'Hi' }),
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${srv.baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rohan Sharma',
        email: 'rohan@psit.ac.in',
        subject: 'Sponsorship Deck',
        message: 'Interested in sponsoring the Horizon Design & Build track at PSIT.',
      }),
    });
    assert.equal(okRes.status, 201);
    const body = await okRes.json();
    assert.equal(body.ok, true);
    assert.match(body.inquiry.ticketId, /^INQ-[0-9A-F]{6}$/);
  } finally {
    await srv.close();
  }
});

test('GET /api/merch and POST /api/merch/orders return catalog and reserve merchandise', async () => {
  const srv = await startTestServer();
  try {
    const catalogRes = await fetch(`${srv.baseUrl}/api/merch`);
    assert.equal(catalogRes.status, 200);
    const catalog = await catalogRes.json();
    assert.equal(catalog.title, 'MERCHANDISE');
    assert.equal(catalog.items.length, 8);

    const orderRes = await fetch(`${srv.baseUrl}/api/merch/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemId: 'ignitia-heavyweight-tee',
        size: 'M',
        quantity: 2,
        name: 'Kabir Singh',
        email: 'kabir@psit.ac.in',
      }),
    });
    assert.equal(orderRes.status, 201);
    const body = await orderRes.json();
    assert.equal(body.ok, true);
    assert.match(body.order.orderCode, /^MERCH-[0-9A-F]{6}$/);
    assert.equal(body.order.totalPrice, 1398);
    assert.equal(body.order.venue, 'PSIT');
  } finally {
    await srv.close();
  }
});
