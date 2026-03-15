const { getPool, sql } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const sendEmail = require('../utils/sendEmail');
const { sendSuccessResponse, sendErrorResponse, validateRegisterData } = require('../utils/validators'); 

// Register User
exports.register = async (req, res) => {
  try {
    const { hoTen, tenDangNhap, email, soDienThoai, matKhau } = req.body;

    if (!hoTen || !tenDangNhap || !email || !soDienThoai || !matKhau) {
      return sendErrorResponse(res, 400, 'Vui lòng nhập đầy đủ thông tin');
    }

    const pool = getPool();

    // Kiểm tra trùng lặp Tên đăng nhập, Email VÀ Số điện thoại
    const checkUser = await pool.request()
      .input('tenDangNhap', sql.VarChar, tenDangNhap)
      .input('email', sql.VarChar, email)
      .input('soDienThoai', sql.VarChar, soDienThoai)
      .query(`
        SELECT TenDangNhap, Email, SoDienThoai 
        FROM NguoiDung 
        WHERE TenDangNhap = @tenDangNhap OR Email = @email OR SoDienThoai = @soDienThoai
      `);

    if (checkUser.recordset.length > 0) {
      const existingUser = checkUser.recordset[0];
      if (existingUser.TenDangNhap === tenDangNhap) {
        return sendErrorResponse(res, 400, 'Tên đăng nhập này đã tồn tại');
      }
      if (existingUser.Email === email) {
        return sendErrorResponse(res, 400, 'Email này đã được đăng ký');
      }
      if (existingUser.SoDienThoai === soDienThoai) {
        return sendErrorResponse(res, 400, 'Số điện thoại này đã được sử dụng');
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(matKhau, 10);

    // Thêm TenDangNhap vào câu lệnh INSERT
    const result = await pool.request()
      .input('maVaiTro', sql.Int, 3) 
      .input('hoTen', sql.NVarChar, hoTen)
      .input('tenDangNhap', sql.VarChar, tenDangNhap)
      .input('email', sql.VarChar, email)
      .input('soDienThoai', sql.VarChar, soDienThoai)
      .input('matKhau', sql.VarChar, hashedPassword)
      .query(`
        INSERT INTO NguoiDung (MaVaiTro, HoTen, TenDangNhap, Email, SoDienThoai, MatKhau)
        OUTPUT inserted.MaNguoiDung, inserted.TenDangNhap, inserted.Email, inserted.HoTen, inserted.MaVaiTro
        VALUES (@maVaiTro, @hoTen, @tenDangNhap, @email, @soDienThoai, @matKhau)
      `);

    const newUser = result.recordset[0];

    // Generate token
    const token = jwt.sign(
      { maNguoiDung: newUser.MaNguoiDung, tenDangNhap: newUser.TenDangNhap, maVaiTro: newUser.MaVaiTro },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '1d' }
    );

    sendSuccessResponse(res, 201, 'Đăng ký tài khoản thành công', {
      token,
      user: newUser
    });
  } catch (error) {
    console.error('Register error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ khi đăng ký');
  }
};

// Login User
exports.login = async (req, res) => {
  try {
    const { tenDangNhap, matKhau } = req.body;

    if (!tenDangNhap || !matKhau) {
      return sendErrorResponse(res, 400, 'Vui lòng nhập tên đăng nhập và mật khẩu');
    }

    const pool = getPool();
    const result = await pool.request()
      .input('tenDangNhap', sql.VarChar, tenDangNhap)
      .query(`
        SELECT MaNguoiDung, TenDangNhap, Email, HoTen, MatKhau, MaVaiTro
        FROM NguoiDung
        WHERE TenDangNhap = @tenDangNhap AND DaXoa = 0
      `);

    if (result.recordset.length === 0) {
      return sendErrorResponse(res, 401, 'Tên đăng nhập hoặc mật khẩu không chính xác');
    }

    const user = result.recordset[0];
    const validPassword = await bcrypt.compare(matKhau, user.MatKhau);

    if (!validPassword) {
      return sendErrorResponse(res, 401, 'Tên đăng nhập hoặc mật khẩu không chính xác');
    }

    const token = jwt.sign(
      { maNguoiDung: user.MaNguoiDung, tenDangNhap: user.TenDangNhap, maVaiTro: user.MaVaiTro },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || '1d' }
    );

    sendSuccessResponse(res, 200, 'Đăng nhập thành công', {
      token,
      user: {
        maNguoiDung: user.MaNguoiDung,
        tenDangNhap: user.TenDangNhap,
        email: user.Email,
        hoTen: user.HoTen,
        maVaiTro: user.MaVaiTro
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ khi đăng nhập');
  }
};

// Get user profile
exports.getProfile = async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request()
      .input('maNguoiDung', sql.Int, req.user.maNguoiDung)
      .query(`
        SELECT MaNguoiDung, TenDangNhap, Email, HoTen, SoDienThoai, SoDuVi, MaVaiTro, NgayTaoTaiKhoan
        FROM NguoiDung
        WHERE MaNguoiDung = @maNguoiDung AND DaXoa = 0
      `);

    if (result.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy người dùng');
    }

    const raw = result.recordset[0];

    sendSuccessResponse(res, 200, 'Lấy thông tin cá nhân thành công', {
      maNguoiDung: raw.MaNguoiDung,
      tenDangNhap: raw.TenDangNhap,
      email: raw.Email,
      hoTen: raw.HoTen,
      soDienThoai: raw.SoDienThoai,
      soDuVi: raw.SoDuVi,
      maVaiTro: raw.MaVaiTro,
      ngayTaoTaiKhoan: raw.NgayTaoTaiKhoan
    });
  } catch (error) {
    console.error('Get profile error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// 1. Hàm Xử lý Quên Mật Khẩu (ĐÃ SỬA LỖI LỆCH MÚI GIỜ)
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return sendErrorResponse(res, 400, 'Vui lòng cung cấp email');
    }

    const pool = getPool();
    
    // 1. Kiểm tra xem email có tồn tại trong NguoiDung không
    const userResult = await pool.request()
      .input('email', sql.VarChar, email)
      .query('SELECT MaNguoiDung, HoTen FROM NguoiDung WHERE Email = @email AND DaXoa = 0');

    if (userResult.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy tài khoản với email này');
    }

    // 2. Tạo Token ngẫu nhiên (Không dùng giờ của Node.js nữa)
    const resetToken = crypto.randomBytes(32).toString('hex');

    // 3. LƯU VÀO BẢNG MỚI: Dùng DATEADD của SQL Server để lấy giờ chuẩn
    await pool.request()
      .input('email', sql.VarChar, email)
      .input('token', sql.VarChar, resetToken)
      .query(`
        INSERT INTO DatLaiMatKhau (Email, Token, NgayHetHan, DaSuDung) 
        VALUES (@email, @token, DATEADD(minute, 15, GETDATE()), 0)
      `);

    // 4. Gửi email
    const resetUrl = `http://localhost:5173/reset-password/${resetToken}`;
    const message = `
      <h2>Xin chào ${userResult.recordset[0].HoTen},</h2>
      <p>Bạn đã yêu cầu đặt lại mật khẩu. Vui lòng click vào link bên dưới:</p>
      <a href="${resetUrl}" style="padding: 10px 20px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">Đặt lại mật khẩu</a>
      <p>Link này sẽ hết hạn sau 15 phút.</p>
    `;

    await sendEmail({
      email: email,
      subject: 'Yêu cầu đặt lại mật khẩu - SportBooking',
      html: message
    });

    sendSuccessResponse(res, 200, 'Link đặt lại mật khẩu đã được gửi vào email của bạn');
  } catch (error) {
    console.error('Forgot password error:', error);
    sendErrorResponse(res, 500, 'Lỗi khi gửi email đặt lại mật khẩu');
  }
};

// 2. Hàm Đặt Lại Mật Khẩu
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { matKhauMoi } = req.body;

    if (!matKhauMoi) {
      return sendErrorResponse(res, 400, 'Vui lòng nhập mật khẩu mới');
    }

    const pool = getPool();

    // 1. Tìm Token trong bảng DatLaiMatKhau (So sánh với GETDATE() của SQL)
    const tokenResult = await pool.request()
      .input('token', sql.VarChar, token)
      .query(`
        SELECT Email 
        FROM DatLaiMatKhau 
        WHERE Token = @token AND NgayHetHan > GETDATE() AND DaSuDung = 0
      `);

    if (tokenResult.recordset.length === 0) {
      return sendErrorResponse(res, 400, 'Link đặt lại mật khẩu không hợp lệ, đã hết hạn hoặc đã được sử dụng');
    }

    const email = tokenResult.recordset[0].Email;

    // 2. Hash mật khẩu mới
    const hashedPassword = await bcrypt.hash(matKhauMoi, 10);

    // 3. Cập nhật mật khẩu trong bảng NguoiDung
    await pool.request()
      .input('email', sql.VarChar, email)
      .input('matKhau', sql.VarChar, hashedPassword)
      .query(`
        UPDATE NguoiDung 
        SET MatKhau = @matKhau 
        WHERE Email = @email
      `);

    // 4. Đánh dấu Token này là "Đã sử dụng"
    await pool.request()
      .input('token', sql.VarChar, token)
      .query(`
        UPDATE DatLaiMatKhau 
        SET DaSuDung = 1 
        WHERE Token = @token
      `);

    sendSuccessResponse(res, 200, 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay bây giờ.');
  } catch (error) {
    console.error('Reset password error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ khi đặt lại mật khẩu');
  }
};

// 1. Cập nhật thông tin cá nhân
exports.updateProfile = async (req, res) => {
  try {
    const { HoTen, SoDienThoai } = req.body;
    const maNguoiDung = req.user.maNguoiDung; 

    const pool = getPool();
    await pool.request()
      .input('hoTen', sql.NVarChar, HoTen)
      .input('soDienThoai', sql.VarChar, SoDienThoai)
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query(`
        UPDATE NguoiDung 
        SET HoTen = @hoTen, SoDienThoai = @soDienThoai 
        WHERE MaNguoiDung = @maNguoiDung
      `);

    sendSuccessResponse(res, 200, 'Cập nhật thông tin thành công');
  } catch (error) {
    console.error('Update profile error:', error);
    sendErrorResponse(res, 500, 'Lỗi khi cập nhật thông tin');
  }
};

// 2. Đổi mật khẩu (dành cho user đang đăng nhập)
exports.changePassword = async (req, res) => {
  try {
    const { matKhauCu, matKhauMoi } = req.body;
    const maNguoiDung = req.user.maNguoiDung;

    const pool = getPool();
    const userResult = await pool.request()
      .input('id', sql.Int, maNguoiDung)
      .query('SELECT MatKhau FROM NguoiDung WHERE MaNguoiDung = @id');

    if (userResult.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy người dùng. Vui lòng đăng nhập lại.');
    }

    const user = userResult.recordset[0];
    const isMatch = await bcrypt.compare(matKhauCu, user.MatKhau);
    if (!isMatch) {
      return sendErrorResponse(res, 400, 'Mật khẩu cũ không chính xác');
    }

    const hashedPassword = await bcrypt.hash(matKhauMoi, 10);
    await pool.request()
      .input('pass', sql.VarChar, hashedPassword)
      .input('id', sql.Int, maNguoiDung)
      .query('UPDATE NguoiDung SET MatKhau = @pass WHERE MaNguoiDung = @id');

    sendSuccessResponse(res, 200, 'Đổi mật khẩu thành công');
  } catch (error) {
    console.error('Change password error:', error);
    sendErrorResponse(res, 500, 'Lỗi khi đổi mật khẩu');
  }
};