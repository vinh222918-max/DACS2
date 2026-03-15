const sql = require('mssql');
require('dotenv').config();

const config = {
  // Thêm tiền tố DB_ để không bị đụng hàng với hệ thống
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_DATABASE,
  server: process.env.DB_SERVER,
  port: parseInt(process.env.DB_PORT || 1433), // Cấp số mặc định là 1433 nếu quên cài trong .env
  
  // Thêm giới hạn Pool để chống quá tải (Rate Limiting)
  pool: {
    max: 10, // Số kết nối tối đa cùng lúc
    min: 0,
    idleTimeoutMillis: 30000 // Tự đóng kết nối nếu rảnh rỗi quá 30 giây
  },
  options: {
    encrypt: true, // Bắt buộc true nếu dùng Azure SQL, false nếu dùng local đôi khi cần thiết
    trustServerCertificate: true, // Rất quan trọng khi chạy localhost không có SSL
    enableKeepAlive: true,
    connectTimeout: 15000
  }
};

let pool = null;

const initializePool = async () => {
  try {
    // Tránh việc lỡ tay gọi initializePool nhiều lần
    if (pool) return pool; 
    
    pool = new sql.ConnectionPool(config);
    await pool.connect();
    console.log('✅ Connected to SQL Server successfully');
    return pool;
  } catch (error) {
    console.error('❌ Database connection error:', error);
    process.exit(1); // Dừng server ngay nếu không nối được DB (tránh lỗi dây chuyền)
  }
};

const getPool = () => {
  if (!pool) {
    throw new Error('Database pool not initialized. Call initializePool first in server.js.');
  }
  return pool;
};

module.exports = { initializePool, getPool, sql };