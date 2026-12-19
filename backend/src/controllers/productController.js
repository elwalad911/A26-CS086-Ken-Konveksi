const catalogRepository = require('../services/database/catalogRepository');
const {
  createProductSchema,
  updateProductSchema
} = require('../validators/requestValidator');

const getProducts = async (req, res, next) => {
  try {
    const { category } = req.query;
    const products = await catalogRepository.getProducts(category);

    return res.status(200).json({
      status: 'success',
      data: products
    });
  } catch (error) {
    return next(error);
  }
};

const getProductBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const product = await catalogRepository.getProductBySlug(slug);

    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: 'Produk tidak ditemukan'
      });
    }

    return res.status(200).json({
      status: 'success',
      data: product
    });
  } catch (error) {
    return next(error);
  }
};

const createProduct = async (req, res, next) => {
  const { error, value } = createProductSchema.validate(req.body, {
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
    const product = await catalogRepository.createProduct(value);
    return res.status(201).json({
      status: 'success',
      data: product
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return next(err);
  }
};

const updateProduct = async (req, res, next) => {
  const { error, value } = updateProductSchema.validate(req.body, {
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
    const product = await catalogRepository.updateProduct(req.params.id, value);
    if (!product) {
      return res.status(404).json({
        status: 'error',
        message: 'Produk tidak ditemukan'
      });
    }

    return res.status(200).json({
      status: 'success',
      data: product
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return next(err);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const deleted = await catalogRepository.deleteProduct(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        status: 'error',
        message: 'Produk tidak ditemukan'
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Produk berhasil dihapus',
      data: deleted
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        status: 'error',
        message: err.message
      });
    }
    return next(err);
  }
};

const getFabrics = async (req, res, next) => {
  try {
    const fabrics = await catalogRepository.getFabrics();

    return res.status(200).json({
      status: 'success',
      data: fabrics
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getFabrics
};
