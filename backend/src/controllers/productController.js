const catalogRepository = require('../services/database/catalogRepository');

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

module.exports = { getProducts, getProductBySlug, getFabrics };
