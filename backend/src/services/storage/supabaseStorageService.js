const crypto = require('node:crypto');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXTENSION_BY_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

function createHttpError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function normalizeMime(mime) {
  const value = String(mime || '')
    .trim()
    .toLowerCase()
    .split(';')[0]
    .trim();
  if (value === 'image/jpg') return 'image/jpeg';
  return value;
}

function detectImageMime(buffer) {
  if (!buffer || buffer.length < 3) return null;

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

function validateImageBuffer(buffer, declaredMime) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createHttpError(400, 'File gambar wajib dikirim sebagai binary body.');
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    throw createHttpError(413, 'Ukuran gambar maksimal 5 MB.');
  }

  const normalizedDeclared = normalizeMime(declaredMime);
  if (normalizedDeclared && !ALLOWED_MIME_TYPES.has(normalizedDeclared)) {
    throw createHttpError(
      400,
      'Format gambar harus image/jpeg, image/png, atau image/webp.'
    );
  }

  const detected = detectImageMime(buffer);
  if (!detected) {
    throw createHttpError(
      400,
      'Isi file bukan gambar JPEG, PNG, atau WebP yang valid.'
    );
  }

  if (normalizedDeclared && normalizedDeclared !== detected) {
    throw createHttpError(
      400,
      `Tipe file (${detected}) tidak cocok dengan Content-Type (${normalizedDeclared}).`
    );
  }

  return detected;
}

function getSupabaseStorageConfig() {
  return {
    supabaseUrl: process.env.SUPABASE_URL?.trim() || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
    productBucket:
      process.env.SUPABASE_STORAGE_PRODUCT_BUCKET?.trim() || 'product-images',
    portfolioBucket:
      process.env.SUPABASE_STORAGE_PORTFOLIO_BUCKET?.trim() || 'portfolio-images'
  };
}

function isSupabaseStorageConfigured() {
  const { supabaseUrl, serviceRoleKey } = getSupabaseStorageConfig();
  return Boolean(supabaseUrl && serviceRoleKey);
}

function encodeObjectPath(objectPath) {
  return String(objectPath)
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function buildPublicUrl(supabaseUrl, bucket, objectPath) {
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/${encodeURIComponent(
    bucket
  )}/${encodeObjectPath(objectPath)}`;
}

function sanitizeFolder(folder) {
  const parts = String(folder || 'portfolio')
    .split('/')
    .map((part) => part.trim().replace(/[^a-zA-Z0-9._-]/g, '-'))
    .filter(Boolean);
  return parts.length > 0 ? parts.join('/') : 'portfolio';
}

function buildObjectPath({ folder, filename, mime }) {
  if (filename) {
    const base = String(filename).trim().replace(/[^a-zA-Z0-9._-]/g, '-');
    if (base) {
      const path = `${sanitizeFolder(folder)}/${base}`;
      return path;
    }
  }

  const extension = EXTENSION_BY_MIME[mime] || 'jpg';
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${extension}`;
  return `${sanitizeFolder(folder)}/${uniqueName}`;
}

async function uploadImageBuffer({
  buffer,
  mime,
  bucket,
  folder = 'portfolio',
  filename
} = {}) {
  const detectedMime = validateImageBuffer(buffer, mime);
  const config = getSupabaseStorageConfig();

  if (!config.supabaseUrl || !config.serviceRoleKey) {
    throw createHttpError(
      503,
      'Supabase Storage belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di backend/.env.'
    );
  }

  const targetBucket = bucket || config.portfolioBucket;
  if (!targetBucket) {
    throw createHttpError(503, 'Bucket Supabase Storage belum dikonfigurasi.');
  }

  const objectPath = buildObjectPath({
    folder,
    filename,
    mime: detectedMime
  });
  const endpoint = `${config.supabaseUrl.replace(
    /\/+$/,
    ''
  )}/storage/v1/object/${encodeURIComponent(targetBucket)}/${encodeObjectPath(
    objectPath
  )}`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.serviceRoleKey}`,
        apikey: config.serviceRoleKey,
        'Content-Type': detectedMime,
        'x-upsert': 'true',
        'cache-control': '3600'
      },
      body: buffer
    });
  } catch (error) {
    throw createHttpError(
      502,
      `Gagal menghubungi Supabase Storage: ${error.message}`
    );
  }

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw createHttpError(
      502,
      `Upload ke Supabase Storage gagal (${response.status})${text ? `: ${text.slice(0, 200)}` : ''}`
    );
  }

  return {
    image_url: buildPublicUrl(config.supabaseUrl, targetBucket, objectPath),
    path: objectPath
  };
}

module.exports = {
  MAX_IMAGE_BYTES,
  ALLOWED_MIME_TYPES,
  getSupabaseStorageConfig,
  isSupabaseStorageConfigured,
  normalizeMime,
  detectImageMime,
  validateImageBuffer,
  buildPublicUrl,
  uploadImageBuffer
};
