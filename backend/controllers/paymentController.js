const { getPool, sql } = require('../config/database');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/validators');

// Get payment details
exports.getPaymentDetails = async (req, res) => {
  try {
    const { maDonDat } = req.params;
    const pool = getPool();

    const result = await pool.request()
      .input('maDonDat', sql.Int, maDonDat)
      .input('maNguoiDung', sql.Int, req.user.maNguoiDung)
      .query(`
        SELECT d.MaDonDat, d.TongTien, d.NgayDatSan, d.GioBatDau, d.GioKetThuc,
               d.TrangThaiDon, cs.TenCumSan, st.TenSan, nd.Email, nd.HoTen, nd.SoDuVi
        FROM DonDatSan d
        JOIN SanTap st ON d.MaSan = st.MaSan
        JOIN CumSan cs ON st.MaCumSan = cs.MaCumSan
        JOIN NguoiDung nd ON d.MaKhachHang = nd.MaNguoiDung
        WHERE d.MaDonDat = @maDonDat AND d.MaKhachHang = @maNguoiDung
      `);

    if (result.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy đơn đặt');
    }

    sendSuccessResponse(res, 200, 'Lấy chi tiết thanh toán thành công', result.recordset[0]);
  } catch (error) {
    console.error('Get payment details error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Process payment
exports.processPayment = async (req, res) => {
  try {
    const { maDonDat, phuongThuc, soTien } = req.body;
    const maNguoiDung = req.user.maNguoiDung;
    const pool = getPool();

    if (!maDonDat || !phuongThuc || !soTien) {
      return sendErrorResponse(res, 400, 'Dữ liệu thanh toán không đầy đủ');
    }

    // 1. Kiểm tra đơn hàng VÀ trạng thái VÀ số dư ví (Gộp chung vào 1 query cho lẹ)
    const validateData = await pool.request()
      .input('maDonDat', sql.Int, maDonDat)
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query(`
        SELECT d.TongTien, d.TrangThaiDon, nd.SoDuVi 
        FROM DonDatSan d
        JOIN NguoiDung nd ON d.MaKhachHang = nd.MaNguoiDung
        WHERE d.MaDonDat = @maDonDat AND d.MaKhachHang = @maNguoiDung
      `);

    if (validateData.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy đơn đặt sân');
    }

    const { TongTien, TrangThaiDon, SoDuVi } = validateData.recordset[0];

    // Chỉ cho phép thanh toán nếu đơn chưa được thanh toán/hủy
    if (TrangThaiDon === 'DaXacNhan' || TrangThaiDon === 'HoanThanh') {
      return sendErrorResponse(res, 400, 'Đơn này đã được thanh toán trước đó');
    }
    if (TrangThaiDon === 'DaHuy') {
      return sendErrorResponse(res, 400, 'Không thể thanh toán cho đơn đã hủy');
    }
    
    // Kiểm tra số tiền Client gửi lên có khớp DB không
    if (parseFloat(soTien) !== parseFloat(TongTien)) {
      return sendErrorResponse(res, 400, 'Số tiền thanh toán không khớp với hóa đơn');
    }

    // Nếu thanh toán bằng ví, kiểm tra số dư
    if (phuongThuc === 'ViDienTu' && parseFloat(SoDuVi) < parseFloat(TongTien)) {
      return sendErrorResponse(res, 400, 'Số dư ví không đủ để thanh toán. Vui lòng nạp thêm.');
    }

    // 2. KHỞI TẠO TRANSACTION BẢO VỆ TIỀN
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    try {
      // 2.1. Cập nhật trạng thái đơn đặt
      await transaction.request()
        .input('maDonDat', sql.Int, maDonDat)
        .query(`UPDATE DonDatSan SET TrangThaiDon = 'DaXacNhan' WHERE MaDonDat = @maDonDat`);

      // 2.2. Ghi nhận giao dịch Thanh toán
      const paymentResult = await transaction.request()
        .input('maDonDat', sql.Int, maDonDat)
        .input('soTien', sql.Decimal(18, 2), soTien)
        .input('phuongThuc', sql.VarChar, phuongThuc)
        .query(`
          INSERT INTO ThanhToan (MaDonDat, SoTien, PhuongThuc, TrangThaiGiaoDich)
          OUTPUT inserted.MaThanhToan, inserted.TrangThaiGiaoDich
          VALUES (@maDonDat, @soTien, @phuongThuc, 'DaThanhToan')
        `);

      // 2.3. Nếu dùng Ví, tiến hành trừ tiền và lưu lịch sử Ví
      if (phuongThuc === 'ViDienTu') {
        await transaction.request()
          .input('maNguoiDung', sql.Int, maNguoiDung)
          .input('soTien', sql.Decimal(18, 2), soTien)
          .input('loaiGiaoDich', sql.VarChar, 'TruTienDatSan')
          .input('noiDung', sql.NVarChar, `Thanh toán đơn đặt #${maDonDat}`)
          .query(`
            INSERT INTO LichSuGiaoDichVi (MaNguoiDung, LoaiGiaoDich, SoTien, NoiDung)
            VALUES (@maNguoiDung, @loaiGiaoDich, @soTien, @noiDung);

            UPDATE NguoiDung SET SoDuVi = SoDuVi - @soTien WHERE MaNguoiDung = @maNguoiDung;
          `);
      }

      // NẾU TẤT CẢ THÀNH CÔNG, LƯU VÀO DATABASE
      await transaction.commit();

      sendSuccessResponse(res, 201, 'Thanh toán thành công', {
        paymentId: paymentResult.recordset[0].MaThanhToan,
        status: paymentResult.recordset[0].TrangThaiGiaoDich,
        soDuViMoi: phuongThuc === 'ViDienTu' ? (SoDuVi - soTien) : SoDuVi
      });

    } catch (txError) {
      // NẾU CÓ BẤT KỲ LỖI GÌ XẢY RA TRONG LÚC XỬ LÝ, HOÀN TÁC TOÀN BỘ (ROLLBACK)
      await transaction.rollback();
      throw txError; // Quăng lỗi ra ngoài khối catch cha để log
    }

  } catch (error) {
    console.error('Process payment error:', error);
    sendErrorResponse(res, 500, 'Lỗi khi xử lý thanh toán, vui lòng thử lại');
  }
};

// Get payment history
exports.getPaymentHistory = async (req, res) => {
  try {
    const maNguoiDung = req.user.maNguoiDung;
    const pool = getPool();

    const result = await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query(`
        SELECT t.MaThanhToan, t.SoTien, t.PhuongThuc, t.TrangThaiGiaoDich,
               t.NgayThanhToan, d.MaDonDat, cs.TenCumSan
        FROM ThanhToan t
        JOIN DonDatSan d ON t.MaDonDat = d.MaDonDat
        JOIN SanTap s ON d.MaSan = s.MaSan
        JOIN CumSan cs ON s.MaCumSan = cs.MaCumSan
        WHERE d.MaKhachHang = @maNguoiDung
        ORDER BY t.NgayThanhToan DESC
      `);

    sendSuccessResponse(res, 200, 'Lấy lịch sử thanh toán thành công', result.recordset);
  } catch (error) {
    console.error('Get payment history error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Deposit funds (Nạp ví)
exports.depositFunds = async (req, res) => {
  try {
    const { soTien, phuongThuc } = req.body;
    const maNguoiDung = req.user.maNguoiDung;

    if (!soTien || soTien <= 0 || soTien > 50000000) {
      return sendErrorResponse(res, 400, 'Số tiền nạp không hợp lệ (tối đa 50 triệu)');
    }

    const pool = getPool();
    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    try {
      const result = await transaction.request()
        .input('maNguoiDung', sql.Int, maNguoiDung)
        .input('soTien', sql.Decimal(18, 2), soTien)
        .input('phuongThuc', sql.VarChar, phuongThuc || 'BankTransfer')
        .query(`
          INSERT INTO LichSuGiaoDichVi (MaNguoiDung, LoaiGiaoDich, SoTien, NoiDung)
          OUTPUT inserted.MaGiaoDichVi
          VALUES (@maNguoiDung, 'NapTien', @soTien, @phuongThuc);

          UPDATE NguoiDung SET SoDuVi = SoDuVi + @soTien WHERE MaNguoiDung = @maNguoiDung;
          
          SELECT SoDuVi FROM NguoiDung WHERE MaNguoiDung = @maNguoiDung;
        `);

      await transaction.commit();

      sendSuccessResponse(res, 201, 'Nạp tiền thành công', {
        transactionId: result.recordsets[0][0].MaGiaoDichVi,
        amountAdded: soTien,
        newBalance: result.recordsets[1][0].SoDuVi
      });
    } catch (txError) {
      await transaction.rollback();
      throw txError;
    }
  } catch (error) {
    console.error('Deposit funds error:', error);
    sendErrorResponse(res, 500, 'Lỗi khi nạp tiền, vui lòng thử lại');
  }
};