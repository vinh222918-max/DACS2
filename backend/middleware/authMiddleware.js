const jwt = require('jsonwebtoken');
// Import hàm chuẩn hóa lỗi của dự án
const { sendErrorResponse } = require('../utils/validators');

const authMiddleware = (req, res, next) => {
  // 1. Lấy header Authorization
  const authHeader = req.headers.authorization;

  // 2. Kiểm tra xem header có tồn tại và đúng chuẩn 'Bearer <token>' không
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendErrorResponse(res, 401, 'Từ chối truy cập: Không tìm thấy token hoặc sai định dạng');
  }

  // 3. Tách lấy chuỗi token
  const token = authHeader.split(' ')[1];

  try {
    // 4. Giải mã và xác thực token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // 5. Gắn thông tin user vào request để các Controller phía sau sử dụng
    req.user = decoded; 
    
    next(); // Cho phép đi tiếp vào Controller
  } catch (error) {
    // 6. Phân loại lỗi chi tiết để Frontend dễ xử lý
    if (error.name === 'TokenExpiredError') {
      return sendErrorResponse(res, 401, 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại');
    }
    return sendErrorResponse(res, 401, 'Token xác thực không hợp lệ');
  }
};

const isAdmin = (req, res, next) => {
  // Kiểm tra xem user có tồn tại và có MaVaiTro là Admin không.
  // LƯU Ý: Thay số 1 bằng mã vai trò Admin tương ứng trong database của bạn (nếu là chuỗi thì dùng 'ADMIN')
  if (req.user && (req.user.MaVaiTro === 1 || req.user.MaVaiTro === 'Admin' || req.user.MaVaiTro === 'admin')) {
    next(); // Nếu hợp lệ -> Cho phép đi tiếp vào Controller lấy dữ liệu
  } else {
    // Nếu không phải Admin -> Ném ra chính lỗi 403 Forbidden mà bạn đang gặp
    return sendErrorResponse(res, 403, 'Từ chối truy cập: Yêu cầu quyền Quản trị viên');
  }
};

module.exports = { authMiddleware , isAdmin };