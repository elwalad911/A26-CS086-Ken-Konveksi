const express = require('express');
const router = express.Router();

const { getProducts, getProductBySlug, getFabrics } = require('../controllers/productController');
const { calculateOrderEstimate } = require('../controllers/orderController');
const { handleChat } = require('../controllers/chatController');

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Server Backend KEN KONVEKSI aktif',
    timestamp: new Date().toISOString()
  });
});

// Katalog & Bahan
router.get('/products', getProducts);
router.get('/products/:slug', getProductBySlug);
router.get('/fabrics', getFabrics);

// Kalkulator Estimasi & Generator WA
router.post('/orders/estimate', calculateOrderEstimate);

// Proxy AI Consultant Chatbot
router.post('/chat', handleChat);

module.exports = router;