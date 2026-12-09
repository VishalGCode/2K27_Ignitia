import crypto from 'node:crypto';

export class RazorpayIntegrationError extends Error {
  constructor(publicMessage, statusCode = 500, code = 'RAZORPAY_ERROR') {
    super(publicMessage);
    this.name = 'RazorpayIntegrationError';
    this.publicMessage = publicMessage;
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function getMissingRazorpayEnvVars() {
  const missing = [];
  if (!String(process.env.RAZORPAY_KEY_ID || '').trim()) {
    missing.push('RAZORPAY_KEY_ID');
  }
  if (!String(process.env.RAZORPAY_KEY_SECRET || '').trim()) {
    missing.push('RAZORPAY_KEY_SECRET');
  }
  return missing;
}

export function getRazorpayConfig() {
  const missing = getMissingRazorpayEnvVars();
  if (missing.length > 0) {
    console.error(`[Razorpay] Missing required environment variable(s): ${missing.join(', ')}`);
    throw new RazorpayIntegrationError('payment provider misconfigured', 500, 'RAZORPAY_MISCONFIGURED');
  }

  return {
    keyId: String(process.env.RAZORPAY_KEY_ID).trim(),
    keySecret: String(process.env.RAZORPAY_KEY_SECRET).trim(),
  };
}

export async function getRazorpayClient() {
  const { keyId, keySecret } = getRazorpayConfig();

  let Razorpay;
  try {
    const mod = await import('razorpay');
    Razorpay = mod.default || mod;
  } catch (err) {
    console.error('[Razorpay] Failed to load razorpay SDK:', err?.message || err);
    throw new RazorpayIntegrationError('payment provider misconfigured', 500, 'RAZORPAY_SDK_IMPORT_ERROR');
  }

  if (typeof Razorpay !== 'function') {
    console.error('[Razorpay] Incompatible razorpay SDK export.');
    throw new RazorpayIntegrationError('payment provider misconfigured', 500, 'RAZORPAY_SDK_INVALID');
  }

  try {
    const client = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    return { client, keyId, keySecret };
  } catch (err) {
    console.error('[Razorpay] Failed to initialize SDK client:', err?.message || err);
    throw new RazorpayIntegrationError('payment provider misconfigured', 500, 'RAZORPAY_SDK_INIT_ERROR');
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mapRazorpayError(err) {
  const status = Number(err?.statusCode ?? err?.status);
  const rpCode = err?.error?.code || err?.code || 'UNKNOWN';
  const rpDesc = err?.error?.description || err?.description || err?.message || 'Razorpay API error';

  if (status === 401) {
    console.error(`[Razorpay] Configuration error (${rpCode}): Unauthorized from Razorpay API.`);
    return {
      retryable: false,
      error: new RazorpayIntegrationError('payment provider misconfigured', 500, 'RAZORPAY_UNAUTHORIZED'),
    };
  }

  if (status >= 400 && status < 500) {
    console.warn(`[Razorpay] Request rejected (${status}, ${rpCode}): ${rpDesc}`);
    return {
      retryable: false,
      error: new RazorpayIntegrationError(rpDesc, status, rpCode),
    };
  }

  console.error(`[Razorpay] Transient error (${status || rpCode}): ${rpDesc}`);
  return {
    retryable: true,
    error: new RazorpayIntegrationError(
      'Payment provider temporarily unavailable. Please try again.',
      503,
      'RAZORPAY_UNAVAILABLE'
    ),
  };
}

/**
 * Executes a Razorpay SDK call with bounded exponential backoff on transient 5xx/network failures.
 * Never retries 4xx or 401 configuration errors.
 */
export async function withRazorpayRetry(operation, maxRetries = 2) {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (err) {
      const mapped = mapRazorpayError(err);
      if (!mapped.retryable || attempt >= maxRetries) {
        throw mapped.error;
      }
      const delayMs = 250 * Math.pow(2, attempt);
      attempt += 1;
      await sleep(delayMs);
    }
  }
}

/**
 * Verifies Razorpay Checkout payment signature using HMAC-SHA256 and constant-time comparison.
 */
export function verifyRazorpaySignature({ orderId, paymentId, signature, keySecret }) {
  if (!orderId || !paymentId || !signature || !keySecret) {
    return false;
  }

  const expectedHex = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const providedBuf = Buffer.from(String(signature).trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}
