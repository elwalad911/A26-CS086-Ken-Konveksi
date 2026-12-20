const express = require('express');
const router = express.Router();

const {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  getFabrics
} = require('../controllers/productController');
const {
  calculateOrderEstimate,
  listOrders,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder
} = require('../controllers/orderController');
const { handleChat } = require('../controllers/chatController');
const { getHealth, getReadiness } = require('../controllers/healthController');
const { login, logout, me } = require('../controllers/authController');
const { uploadImage } = require('../controllers/uploadController');
const {
  listPublicPortfolio,
  listAdminPortfolio,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
  uploadPortfolioImage
} = require('../controllers/portfolioController');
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
router.post('/products', authMiddleware, createProduct);
router.put('/products/:id', authMiddleware, updateProduct);
router.delete('/products/:id', authMiddleware, deleteProduct);
router.get('/fabrics', getFabrics);

// Upload Gambar Produk ke Cloudinary (Admin)
router.post('/uploads/image', authMiddleware, uploadImage);

// Portofolio (publik baca item tayang; CRUD & upload khusus admin)
router.get('/portfolio', listPublicPortfolio);
router.get('/admin/portfolio', authMiddleware, listAdminPortfolio);
router.post('/admin/portfolio', authMiddleware, createPortfolioItem);
router.post(
  '/admin/portfolio/upload',
  authMiddleware,
  express.raw({
    type: ['image/jpeg', 'image/png', 'image/webp'],
    limit: '5mb'
  }),
  uploadPortfolioImage
);
router.put('/admin/portfolio/:id', authMiddleware, updatePortfolioItem);
router.delete('/admin/portfolio/:id', authMiddleware, deletePortfolioItem);

// Kalkulator Estimasi & Generator WA
router.post('/orders/estimate', calculateOrderEstimate);

// CRUD Catatan Pesanan (Admin)
router.get('/orders', authMiddleware, listOrders);
router.post('/orders', authMiddleware, createOrder);
router.get('/orders/:id', authMiddleware, getOrder);
router.put('/orders/:id', authMiddleware, updateOrder);
router.delete('/orders/:id', authMiddleware, deleteOrder);

// Proxy AI Consultant Chatbot (rate limit lebih ketat).
router.post('/chat', chatLimiter, handleChat);

module.exports = router;
