const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { initializePool } = require('./config/database');

// Import hàm chuẩn hóa Response
const { sendErrorResponse } = require('./utils/validators'); 

// Import routes
const authRoutes = require('./routes/authRoutes');
const facilityRoutes = require('./routes/facilityRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const facilityOwnerRoutes = require('./routes/facilityOwnerRoutes');


// Import services
const { verifyEmailConnection } = require('./services/emailService');

const app = express();

// ==========================================
// MIDDLEWARE CƠ BẢN
// ==========================================
// Cấu hình CORS chặt chẽ dựa trên .env
const corsOptions = {
  origin: process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : '*',
  credentials: true, // Cho phép gửi cookie/token
};
app.use(cors(corsOptions));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================================
// ROUTES (ĐỊNH TUYẾN)
// ==========================================
app.use('/api/auth', authRoutes);
app.use('/api/facilities', facilityRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/owner', facilityOwnerRoutes);

// API Kiểm tra sức khỏe Server (Health check)
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: '🚀 Máy chủ hoạt động bình thường' });
});

// ==========================================
// XỬ LÝ LỖI (ERROR HANDLING)
// ==========================================
// 1. Bắt lỗi 404 (Sai đường dẫn API)
app.use('*', (req, res) => {
  sendErrorResponse(res, 404, `Không tìm thấy đường dẫn API: ${req.originalUrl}`);
});

// 2. Middleware xử lý lỗi tổng (Global Error Handler)
app.use((err, req, res, next) => {
  console.error('🔥 Lỗi Hệ Thống:', err);
  // Đồng bộ format lỗi chung của dự án
  sendErrorResponse(res, 500, 'Lỗi hệ thống máy chủ, vui lòng thử lại sau!');
});

// ==========================================
// KHỞI ĐỘNG SERVER
// ==========================================
// Đã sửa APP_PORT thành PORT để tương thích khi Deploy lên mạng
const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    // 1. Kết nối Database trước
    await initializePool();
    
    // 2. Test dịch vụ Email (Nếu bạn có cấu hình)
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      verifyEmailConnection();
    }
    
    // 3. Mở Server lắng nghe request
    app.listen(PORT, () => {
      console.log(`=================================`);
      console.log(`🚀 Server đang chạy tại: http://localhost:${PORT}`);
      console.log(`🔧 Môi trường: ${process.env.NODE_ENV}`);
      console.log(`=================================`);
    });
  } catch (error) {
    console.error('❌ Khởi động server thất bại:', error);
    process.exit(1); // Thoát ứng dụng nếu có lỗi nghiêm trọng
  }
};

startServer();