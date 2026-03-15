const express = require('express');
const adminController = require('../controllers/adminController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// Admin-only middleware
const adminOnly = (req, res, next) => {
  const roleId = req.user.MaVaiTro || req.user.maVaiTro;
  if (roleId === 1) {
    next();
  } else {
    res.status(403).json({ message: 'Unauthorized - Admin only' });
  }
};

router.use(authMiddleware);
router.use(adminOnly);

// ── Routes cũ (giữ nguyên) ──────────────────────────────────
router.get('/stats',                              adminController.getSystemStats);
router.get('/users',                              adminController.getAllUsers);
router.get('/facilities',                         adminController.getAllFacilitiesAdmin);
router.get('/revenue-report',                     adminController.getRevenueReport);
router.delete('/users/:maNguoiDung',              adminController.deleteUser);
router.put('/users/:maNguoiDung/toggle', adminController.toggleUser);
router.patch('/facilities/:maCumSan/status',      adminController.toggleFacilityStatus);

// ── Routes nhật ký (THÊM MỚI) ───────────────────────────────
router.get('/logs',                               adminController.getSystemLogs);
router.get('/logs/hanh-dong',                     adminController.getLogHanhDong);

router.get('/users/deleted',                    adminController.getDeletedUsers);
router.put('/users/:maNguoiDung/restore',       adminController.restoreUser);
router.delete('/users/:maNguoiDung/permanent',  adminController.hardDeleteUser);

module.exports = router;