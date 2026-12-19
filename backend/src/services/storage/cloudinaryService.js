const crypto = require('node:crypto');

const ALLOWED_DATA_URL_PREFIXES = [
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/png;base64,',
  'data:image/webp;base64,',
  'data:image/gif;base64,'
];

function getCloudinaryConfig() {
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
    defaultFolder: process.env.CLOUDINARY_FOLDER?.trim() || 'ken-konveksi/products'
  };
}

function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  return Boolean(cloudName && apiKey && apiSecret);
}

function signParams(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
}

function isValidImageDataUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return ALLOWED_DATA_URL_PREFIXES.some((prefix) => trimmed.toLowerCase().startsWith(prefix));
}

async function uploadImageDataUrl(dataUrl, { folder } = {}) {
  const { cloudName, apiKey, apiSecret, defaultFolder } = getCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret) {
    throw Object.assign(
      new Error(
        'Cloudinary belum dikonfigurasi. Isi CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET di backend/.env.'
      ),
      { statusCode: 503 }
    );
  }

  if (!isValidImageDataUrl(dataUrl)) {
    throw Object.assign(
      new Error('Format gambar harus berupa data URL JPEG, PNG, WebP, atau GIF.'),
      { statusCode: 400 }
    );
  }

  const targetFolder = (folder || defaultFolder).replace(/^\/+|\/+$/g, '');
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ folder: targetFolder, timestamp }, apiSecret);

  const formData = new FormData();
  formData.append('file', dataUrl.trim());
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', targetFolder);
  formData.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.secure_url) {
    const message = payload?.error?.message || 'Gagal mengunggah gambar ke Cloudinary.';
    throw Object.assign(new Error(message), { statusCode: 502 });
  }

  return {
    url: payload.secure_url,
    public_id: payload.public_id,
    width: payload.width ?? null,
    height: payload.height ?? null,
    format: payload.format ?? null
  };
}

module.exports = {
  isCloudinaryConfigured,
  isValidImageDataUrl,
  signParams,
  uploadImageDataUrl
};
