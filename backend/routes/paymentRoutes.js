const express = require('express');
const paymentController = require('../controllers/paymentController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// Áp dụng authMiddleware cho TẤT CẢ các route bên dưới
router.use(authMiddleware);

router.post('/', paymentController.processPayment);
router.get('/history', paymentController.getPaymentHistory);
router.get('/details/:maDonDat', paymentController.getPaymentDetails);
router.post('/deposit', paymentController.depositFunds);

module.exports = router;