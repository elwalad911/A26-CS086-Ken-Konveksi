const express = require('express');
const router = express.Router();

const {
  getProducts,
  getProductBySlug,
  getFabrics
} = require('../controllers/productController');
const { calculateOrderEstimate } = require('../controllers/orderController');
const { handleChat } = require('../controllers/chatController');
const { getHealth, getReadiness } = require('../controllers/healthController');
const { login, logout, me } = require('../controllers/authController');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { chatLimiter } = require('../middleware/rateLimit');

// Health check: liveness ringan + readiness yang benar-benar mengecek database.
router.get('/health', getHealth);
router.get('/health/ready', getReadiness);

// Autentikasi Dashboard
router.post('/auth/login', login);
router.post('/auth/logout', logout);
router.get('/auth/me', authMiddleware, me);

// Katalog & Bahan
router.get('/products', getProducts);
router.get('/products/:slug', getProductBySlug);
router.get('/fabrics', getFabrics);

// Kalkulator Estimasi & Generator WA
router.post('/orders/estimate', calculateOrderEstimate);

// Proxy AI Consultant Chatbot (rate limit lebih ketat).
router.post('/chat', chatLimiter, handleChat);

module.exports = router;
