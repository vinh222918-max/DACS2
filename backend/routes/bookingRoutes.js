const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authMiddleware, bookingController.createBooking);
router.get('/user/bookings', authMiddleware, bookingController.getUserBookings);
router.put('/:maDonDat/cancel', authMiddleware, bookingController.cancelBooking);
router.post('/review', authMiddleware, bookingController.addReview);

module.exports = router;
