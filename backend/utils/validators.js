// Validation utilities
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validatePhone = (phone) => {
  const phoneRegex = /^[0-9]{10,15}$/;
  return phoneRegex.test(phone);
};

const validatePassword = (password) => {
  // Min 6 chars, at least 1 uppercase, 1 lowercase, 1 number
  return password.length >= 6;
};

const validateName = (name) => {
  return name.trim().length >= 2 && name.trim().length <= 100;
};

const validateDate = (date) => {
  const parsedDate = new Date(date);
  return parsedDate instanceof Date && !isNaN(parsedDate) && parsedDate > new Date();
};

const validateTime = (time) => {
  const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(time);
};

const validateRating = (rating) => {
  return rating >= 1 && rating <= 5 && Number.isInteger(rating);
};

const validateBookingData = (data) => {
  const errors = {};

  if (!data.maSan || !Number.isInteger(data.maSan)) {
    errors.maSan = 'Sân không hợp lệ';
  }

  if (!data.ngayDatSan) {
    errors.ngayDatSan = 'Vui lòng chọn ngày';
  } else if (!validateDate(data.ngayDatSan)) {
    errors.ngayDatSan = 'Ngày phải lớn hơn hôm nay';
  }

  if (!data.gioBatDau || !validateTime(data.gioBatDau)) {
    errors.gioBatDau = 'Giờ bắt đầu không hợp lệ';
  }

  if (!data.gioKetThuc || !validateTime(data.gioKetThuc)) {
    errors.gioKetThuc = 'Giờ kết thúc không hợp lệ';
  }

  if (data.gioBatDau && data.gioKetThuc) {
    if (data.gioBatDau >= data.gioKetThuc) {
      errors.gioKetThuc = 'Giờ kết thúc phải sau giờ bắt đầu';
    }
  }

  return Object.keys(errors).length > 0 ? errors : null;
};

const validateRegisterData = (data) => {
  const errors = {};

  if (!data.hoTen || !validateName(data.hoTen)) {
    errors.hoTen = 'Họ tên phải từ 2-100 ký tự';
  }

  if (!data.email || !validateEmail(data.email)) {
    errors.email = 'Email không hợp lệ';
  }

  if (!data.soDienThoai || !validatePhone(data.soDienThoai)) {
    errors.soDienThoai = 'Số điện thoại phải từ 10-15 chữ số';
  }

  if (!data.matKhau || !validatePassword(data.matKhau)) {
    errors.matKhau = 'Mật khẩu phải ít nhất 6 ký tự';
  }

  return Object.keys(errors).length > 0 ? errors : null;
};

const validateReviewData = (data) => {
  const errors = {};

  if (!data.soSao || !validateRating(data.soSao)) {
    errors.soSao = 'Đánh giá phải từ 1-5 sao';
  }

  if (data.noiDung && data.noiDung.length > 1000) {
    errors.noiDung = 'Nhận xét không được vượt quá 1000 ký tự';
  }

  return Object.keys(errors).length > 0 ? errors : null;
};

// Error response formatter
const sendErrorResponse = (res, statusCode, message, errors = null) => {
  res.status(statusCode).json({
    success: false,
    message,
    errors
  });
};

const sendSuccessResponse = (res, statusCode, message, data = null) => {
  res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

// Pagination helper
const getPaginationParams = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.max(1, Math.min(50, parseInt(query.limit) || 10));
  const offset = (page - 1) * limit;

  return { page, limit, offset };
};

module.exports = {
  validateEmail,
  validatePhone,
  validatePassword,
  validateName,
  validateDate,
  validateTime,
  validateRating,
  validateBookingData,
  validateRegisterData,
  validateReviewData,
  sendErrorResponse,
  sendSuccessResponse,
  getPaginationParams
};
