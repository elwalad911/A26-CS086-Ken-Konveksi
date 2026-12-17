const { verifyToken } = require('../services/auth/authService');

const AUTH_COOKIE_NAME = 'ken_dashboard_token';

function parseCookies(header) {
  const cookies = {};
  if (typeof header !== 'string' || !header.trim()) return cookies;

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;

    const key = part.slice(0, separator).trim();
    if (!key) continue;

    let value = part.slice(separator + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }

    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }

  return cookies;
}

function extractToken(req) {
  const headers = req?.headers || {};
  const authorization = headers.authorization || headers.Authorization;
  if (typeof authorization === 'string') {
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (match && match[1].trim()) return match[1].trim();
  }

  const cookies = parseCookies(headers.cookie || headers.Cookie);
  return req?.cookies?.[AUTH_COOKIE_NAME] || cookies[AUTH_COOKIE_NAME] || null;
}

function authMiddleware(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({
      status: 'error',
      message: 'Autentikasi diperlukan.'
    });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    if (err?.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return res.status(401).json({
      status: 'error',
      message: 'Sesi tidak valid atau sudah berakhir.'
    });
  }

  if (!payload) {
    return res.status(401).json({
      status: 'error',
      message: 'Sesi tidak valid atau sudah berakhir.'
    });
  }

  const numericId = Number(payload.sub);
  req.user = {
    id: payload.sub != null && Number.isFinite(numericId) ? numericId : null,
    email: payload.email || null,
    name: payload.name || 'Admin',
    role: payload.role || 'admin'
  };
  req.auth = payload;

  return next();
}

module.exports = authMiddleware;
module.exports.authMiddleware = authMiddleware;
module.exports.AUTH_COOKIE_NAME = AUTH_COOKIE_NAME;
module.exports.extractToken = extractToken;
module.exports.parseCookies = parseCookies;
