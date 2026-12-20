const portfolioRepository = require('../services/database/portfolioRepository');
const {
  uploadImageBuffer,
  normalizeMime
} = require('../services/storage/supabaseStorageService');
const {
  createPortfolioSchema,
  updatePortfolioSchema
} = require('../validators/requestValidator');

function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}

function handleError(error, res, next) {
  if (error?.statusCode) {
    return res.status(error.statusCode).json({
      status: 'error',
      message: error.message
    });
  }
  return next(error);
}

const listPublicPortfolio = async (req, res, next) => {
  try {
    const items = await portfolioRepository.listPortfolioItems({
      includeDrafts: false,
      category: req.query.category
    });
    return res.status(200).json({
      status: 'success',
      data: items
    });
  } catch (error) {
    return handleError(error, res, next);
  }
};

const listAdminPortfolio = async (req, res, next) => {
  try {
    const items = await portfolioRepository.listPortfolioItems({
      includeDrafts: true,
      category: req.query.category
    });
    return res.status(200).json({
      status: 'success',
      data: items
    });
  } catch (error) {
    return handleError(error, res, next);
  }
};

const createPortfolioItem = async (req, res, next) => {
  const { error, value } = createPortfolioSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });
  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  try {
    const slug = value.slug || slugify(value.title) || 'portofolio';
    const item = await portfolioRepository.createPortfolioItem({
      ...value,
      slug
    });
    return res.status(201).json({
      status: 'success',
      data: item
    });
  } catch (err) {
    return handleError(err, res, next);
  }
};

const updatePortfolioItem = async (req, res, next) => {
  const { error, value } = updatePortfolioSchema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true
  });
  if (error) {
    return res.status(400).json({
      status: 'error',
      message: 'Validasi input gagal',
      errors: error.details.map((detail) => detail.message)
    });
  }

  try {
    const item = await portfolioRepository.updatePortfolioItem(
      req.params.id,
      value
    );
    if (!item) {
      return res.status(404).json({
        status: 'error',
        message: 'Item portofolio tidak ditemukan'
      });
    }
    return res.status(200).json({
      status: 'success',
      data: item
    });
  } catch (err) {
    return handleError(err, res, next);
  }
};

const deletePortfolioItem = async (req, res, next) => {
  try {
    const deleted = await portfolioRepository.deletePortfolioItem(
      req.params.id
    );
    if (!deleted) {
      return res.status(404).json({
        status: 'error',
        message: 'Item portofolio tidak ditemukan'
      });
    }
    return res.status(200).json({
      status: 'success',
      message: 'Item portofolio berhasil dihapus',
      data: deleted
    });
  } catch (err) {
    return handleError(err, res, next);
  }
};

const uploadPortfolioImage = async (req, res, next) => {
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
    return res.status(400).json({
      status: 'error',
      message:
        'File gambar wajib dikirim sebagai binary body dengan Content-Type image/jpeg, image/png, atau image/webp.'
    });
  }

  try {
    const declaredMime = normalizeMime(req.headers['content-type']);
    const result = await uploadImageBuffer({
      buffer: req.body,
      mime: declaredMime,
      folder: 'portfolio'
    });
    return res.status(201).json({
      status: 'success',
      data: result
    });
  } catch (err) {
    return handleError(err, res, next);
  }
};

module.exports = {
  listPublicPortfolio,
  listAdminPortfolio,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
  uploadPortfolioImage
};
