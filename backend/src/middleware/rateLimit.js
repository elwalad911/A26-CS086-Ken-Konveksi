const rateLimit = require('express-rate-limit');

const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);

function shouldSkipRateLimit() {
  return (
    process.env.NODE_ENV === 'test' &&
    process.env.ENABLE_RATE_LIMIT_IN_TESTS !== 'true'
  );
}

function createRateLimiter({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: shouldSkipRateLimit,
    message: {
      status: 'error',
      message
    }
  });
}

const globalLimiter = createRateLimiter({
  windowMs: WINDOW_MS,
  limit: Number(process.env.RATE_LIMIT_MAX || 100),
  message:
    'Terlalu banyak permintaan dari IP ini. Silakan coba lagi beberapa saat lagi.'
});

const chatLimiter = createRateLimiter({
  windowMs: WINDOW_MS,
  limit: Number(process.env.CHAT_RATE_LIMIT_MAX || 20),
  message:
    'Batas permintaan chat tercapai. Silakan tunggu beberapa menit sebelum mencoba lagi.'
});

module.exports = {
  createRateLimiter,
  globalLimiter,
  chatLimiter,
  shouldSkipRateLimit
};
