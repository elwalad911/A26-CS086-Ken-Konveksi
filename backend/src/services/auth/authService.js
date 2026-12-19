const crypto = require('crypto');
const postgres = require('../database/postgres');

const fallbackSecret = crypto.randomBytes(32).toString('hex');

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw Object.assign(new Error('AUTH_SECRET belum dikonfigurasi'), {
      statusCode: 503
    });
  }
  return fallbackSecret;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(String(password), salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(actual, expected);
}

function signToken(payload, ttlSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSecret())
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyToken(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, body, signature] = parts;
  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(`${header}.${body}`)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

async function authenticateUser({ email, password }) {
  if (!postgres.isDatabaseConfigured()) {
    throw Object.assign(
      new Error('Database belum dikonfigurasi untuk autentikasi'),
      { statusCode: 503 }
    );
  }

  let rows;

  try {
    ({ rows } = await postgres.query(
      `SELECT id, email, name, role, is_active, password_hash
       FROM public.users
       WHERE email = lower(btrim($1))
         AND is_active = true
       LIMIT 1`,
      [String(email ?? '')]
    ));
  } catch (error) {
    console.error('[AUTH] Query public.users gagal', {
      context: 'authService',
      operation: 'authenticateUser',
      code: error?.code ?? null,
      message: error?.message ?? String(error)
    });
    throw Object.assign(
      new Error('Database autentikasi tidak dapat dijangkau'),
      { statusCode: 503 }
    );
  }

  const user = rows[0];
  if (
    !user ||
    !user.is_active ||
    !verifyPassword(password, user.password_hash)
  ) {
    throw Object.assign(new Error('Email atau kata sandi salah'), {
      statusCode: 401
    });
  }

  const profile = {
    id: Number(user.id),
    email: user.email,
    name: user.name,
    role: user.role
  };
  const token = signToken(
    {
      sub: String(profile.id),
      email: profile.email,
      name: profile.name,
      role: profile.role
    },
    SESSION_TTL_SECONDS
  );

  return { token, user: profile };
}

module.exports = {
  SESSION_TTL_SECONDS,
  authenticateUser,
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken
};
