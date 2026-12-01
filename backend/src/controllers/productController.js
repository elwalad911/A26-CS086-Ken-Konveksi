const seedData = require('../data/seedData.json');

const getProducts = (req, res) => {
  const { category } = req.query;
  let products = seedData.products;

  if (category) {
    products = products.filter(
      (item) => item.category.toLowerCase() === category.toLowerCase()
    );
  }

  return res.status(200).json({
    status: 'success',
    data: products
  });
};

const getProductBySlug = (req, res) => {
  const { slug } = req.params;
  const product = seedData.products.find((item) => item.slug === slug);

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
};

const getFabrics = (req, res) => {
  return res.status(200).json({
    status: 'success',
    data: seedData.fabrics
  });
};

module.exports = { getProducts, getProductBySlug, getFabrics };