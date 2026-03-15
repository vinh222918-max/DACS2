const express = require('express');
const facilityOwnerController = require('../controllers/facilityOwnerController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { sendErrorResponse } = require('../utils/validators'); 
const upload = require('../middleware/uploadMiddleware');


const router = express.Router();


router.post('/images', upload.array('images', 20), facilityOwnerController.uploadImages);       // Upload nhiều ảnh (tối đa 20)
router.get('/images/:loaiThucThe/:maThucThe', facilityOwnerController.getImages);              // Lấy ảnh
router.delete('/images/:maHinhAnh', facilityOwnerController.deleteImage);                      // Xóa ảnh
router.put('/images/:maHinhAnh/set-bia', facilityOwnerController.setAnhBia);    


router.delete('/facilities/:maCumSan', facilityOwnerController.deleteFacility); 
// Middleware kiểm tra quyền Chủ sân (Role = 2)
const facilityOwnerOnly = (req, res, next) => {
  if (req.user && req.user.maVaiTro === 2) { 
    next();
  } else {
    return sendErrorResponse(res, 403, 'Từ chối truy cập: Chức năng này chỉ dành cho Chủ sân');
  }
};

// Áp dụng middleware cho TOÀN BỘ các route bên dưới
router.use(authMiddleware);
router.use(facilityOwnerOnly);

router.post('/prices', facilityOwnerController.addPriceSlot);
router.put('/prices/:maBangGia', facilityOwnerController.updatePrice);
router.get('/prices/:maSan',       facilityOwnerController.getPricesByCourt);
router.delete('/prices/:maBangGia', facilityOwnerController.deletePrice);

router.get('/dashboard-stats', facilityOwnerController.getDashboardStats);
// --- Quản lý thông tin sân ---
router.get('/facilities', facilityOwnerController.getOwnerFacilities);
router.get('/facilities/:maCumSan', facilityOwnerController.getOwnerFacilityDetails);
router.put('/facilities/:maCumSan', facilityOwnerController.updateFacilityInfo);

// --- Quản lý giá tiền / Khung giờ ---


// --- Quản lý đơn đặt sân ---
router.get('/bookings', facilityOwnerController.getOwnerBookings);

// --- Thống kê doanh thu ---
router.get('/revenue', facilityOwnerController.getOwnerRevenue);

// --- Quản lý cụm sân ---
router.post('/facilities', facilityOwnerController.createFacility);        // ✅ Tạo cụm sân mới

// --- Quản lý sân tập ---
router.post('/courts', facilityOwnerController.createCourt);               // ✅ Thêm sân vào cụm
router.delete('/courts/:maSan', facilityOwnerController.deleteCourt);      // ✅ Xóa mềm sân

// --- Môn thể thao ---
router.get('/sports', facilityOwnerController.getSports);                  // ✅ Dropdown môn



    
module.exports = router;