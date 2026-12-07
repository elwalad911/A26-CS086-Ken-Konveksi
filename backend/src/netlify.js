const serverless = require('serverless-http');

const FUNCTION_PREFIX = '/.netlify/functions/api';

function normalizeEventPath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') {
    return '/api/v1/health';
  }

  if (rawPath === FUNCTION_PREFIX || rawPath === `${FUNCTION_PREFIX}/`) {
    return '/api/v1/health';
  }

  if (rawPath.startsWith(`${FUNCTION_PREFIX}/`)) {
    const rest = rawPath.slice(FUNCTION_PREFIX.length);
    return rest.startsWith('/api/') || rest === '/api'
      ? rest
      : `/api${rest}`;
  }

  return rawPath;
}

function configureNetlifyRuntimeEnv(env = process.env) {
  const existingOrigins = String(env.FRONTEND_URL || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const netlifyOrigins = [env.URL, env.DEPLOY_PRIME_URL]
    .map((item) => String(item || '').trim())
    .filter(Boolean);

  if (netlifyOrigins.length > 0) {
    env.FRONTEND_URL = Array.from(
      new Set([...existingOrigins, ...netlifyOrigins])
    ).join(',');
  }
}

function resolveClientIp(headers = {}) {
  const nfIp = headers['x-nf-client-connection-ip'] || headers['X-Nf-Client-Connection-Ip'];
  if (nfIp && typeof nfIp === 'string') return nfIp.trim();

  const forwarded = headers['x-forwarded-for'] || headers['X-Forwarded-For'];
  if (forwarded && typeof forwarded === 'string') {
    const first = forwarded.split(',')[0].trim();
    if (first) return first;
  }

  return '127.0.0.1';
}

function createNetlifyHandler(expressApp) {
  const baseHandler = serverless(expressApp, {
    binary: ['image/*', 'font/*']
  });

  return async function handler(event = {}, context = {}) {
    const normalizedEvent = { ...event };

    if (typeof normalizedEvent.path === 'string') {
      normalizedEvent.path = normalizeEventPath(normalizedEvent.path);
    }
    if (typeof normalizedEvent.rawPath === 'string') {
      normalizedEvent.rawPath = normalizeEventPath(normalizedEvent.rawPath);
    }
    if (typeof normalizedEvent.requestPath === 'string') {
      normalizedEvent.requestPath = normalizeEventPath(
        normalizedEvent.requestPath
      );
    }

    const clientIp = resolveClientIp(normalizedEvent.headers);
    normalizedEvent.requestContext = {
      ...normalizedEvent.requestContext,
      identity: {
        ...normalizedEvent.requestContext?.identity,
        sourceIp: normalizedEvent.requestContext?.identity?.sourceIp || clientIp
      }
    };

    return baseHandler(normalizedEvent, context);
  };
}

let cachedHandler = null;

async function handler(event, context) {
  if (!cachedHandler) {
    configureNetlifyRuntimeEnv();
    const app = require('./app');
    cachedHandler = createNetlifyHandler(app);
  }

  return cachedHandler(event, context);
}

module.exports = {
  FUNCTION_PREFIX,
  normalizeEventPath,
  resolveClientIp,
  configureNetlifyRuntimeEnv,
  createNetlifyHandler,
  handler
};
