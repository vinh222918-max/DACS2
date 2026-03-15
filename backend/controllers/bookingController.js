const { getPool, sql } = require('../config/database');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/validators');

// Create booking
exports.createBooking = async (req, res) => {
  try {
    const { maSan, ngayDatSan, gioBatDau, gioKetThuc, maKhuyenMai, loaiDonDat = 'VangLai' } = req.body;
    const maNguoiDung = req.user.maNguoiDung;

    if (!maSan || !ngayDatSan || !gioBatDau || !gioKetThuc) {
      return sendErrorResponse(res, 400, 'Vui lòng cung cấp đủ thông tin đặt sân');
    }

    const pool = getPool();

    // 1. TỐI ƯU: Tìm Giá tiền trong khung giờ chứa thời gian đặt và tự động tính Tiền Tạm Tính
    const priceResult = await pool.request()
      .input('maSan', sql.Int, maSan)
      .input('gioBatDau', sql.Time, gioBatDau)
      .input('gioKetThuc', sql.Time, gioKetThuc)
      .query(`
        SELECT GiaTien, 
               (DATEDIFF(MINUTE, @gioBatDau, @gioKetThuc) * 1.0 / 60) * GiaTien AS TienTamTinh
        FROM BangGiaKhungGio
        WHERE MaSan = @maSan
          AND GioBatDau <= @gioBatDau
          AND GioKetThuc >= @gioKetThuc
      `);

    if (priceResult.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy bảng giá cho khung giờ này');
    }

    let tongTien = priceResult.recordset[0].TienTamTinh;

    // 2. TỐI ƯU: Xử lý áp dụng Khuyến Mãi (Nếu có)
    if (maKhuyenMai) {
      const voucherCheck = await pool.request()
        .input('maKhuyenMai', sql.Int, maKhuyenMai)
        .query(`
          SELECT PhanTramGiam, SoTienGiamToiDa 
          FROM KhuyenMai 
          WHERE MaKhuyenMai = @maKhuyenMai 
            AND SoLuongConLai > 0 
            AND NgayBatDau <= GETDATE() 
            AND NgayKetThuc >= GETDATE()
        `);
        
      if (voucherCheck.recordset.length > 0) {
        const voucher = voucherCheck.recordset[0];
        let tienGiam = 0;
        
        if (voucher.PhanTramGiam) {
          tienGiam = (tongTien * voucher.PhanTramGiam) / 100;
          if (voucher.SoTienGiamToiDa && tienGiam > voucher.SoTienGiamToiDa) {
            tienGiam = voucher.SoTienGiamToiDa;
          }
        } else if (voucher.SoTienGiamToiDa) {
          tienGiam = voucher.SoTienGiamToiDa;
        }
        
        tongTien = tongTien - tienGiam;
        if (tongTien < 0) tongTien = 0;
      } else {
        return sendErrorResponse(res, 400, 'Mã khuyến mãi không hợp lệ hoặc đã hết hạn');
      }
    }

    // 3. Check Overlap (Logic của bạn rất tuyệt, mình giữ nguyên)
    const overlapCheck = await pool.request()
      .input('maSan', sql.Int, maSan)
      .input('ngayDatSan', sql.Date, ngayDatSan)
      .input('gioBatDau', sql.Time, gioBatDau)
      .input('gioKetThuc', sql.Time, gioKetThuc)
      .query(`
        SELECT COUNT(*) as cnt FROM DonDatSan
        WHERE MaSan = @maSan
          AND NgayDatSan = @ngayDatSan
          AND TrangThaiDon IN ('DangGiuCho', 'ChoDuyet', 'DaXacNhan')
          AND GioBatDau < @gioKetThuc
          AND GioKetThuc > @gioBatDau
      `);

    if (overlapCheck.recordset[0].cnt > 0) {
      return sendErrorResponse(res, 400, 'Khung giờ này đã có người đặt, vui lòng chọn giờ khác');
    }

    // 4. Create booking (Dùng hàm GETDATE() của SQL cho đồng nhất Server Time)
    const bookingResult = await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .input('maSan', sql.Int, maSan)
      .input('maKhuyenMai', sql.Int, maKhuyenMai || null)
      .input('ngayDatSan', sql.Date, ngayDatSan)
      .input('gioBatDau', sql.Time, gioBatDau)
      .input('gioKetThuc', sql.Time, gioKetThuc)
      .input('tongTien', sql.Decimal(18, 2), tongTien)
      .input('loaiDonDat', sql.VarChar, loaiDonDat)
      .query(`
        INSERT INTO DonDatSan (MaKhachHang, MaSan, MaKhuyenMai, NgayDatSan, GioBatDau, GioKetThuc, TongTien, LoaiDonDat, ThoiGianHetHanGiuCho)
        OUTPUT inserted.MaDonDat, inserted.NgayDatSan, inserted.GioBatDau, inserted.GioKetThuc, inserted.TongTien, inserted.TrangThaiDon
        VALUES (@maNguoiDung, @maSan, @maKhuyenMai, @ngayDatSan, @gioBatDau, @gioKetThuc, @tongTien, @loaiDonDat, DATEADD(MINUTE, 15, GETDATE()))
      `);

    sendSuccessResponse(res, 201, 'Tạo đơn đặt sân thành công (Đang giữ chỗ)', bookingResult.recordset[0]);
  } catch (error) {
    // Nếu Trigger Database báo lỗi, sẽ bay vào đây
    console.error('Create booking error:', error);
    sendErrorResponse(res, 500, 'Lỗi hệ thống khi đặt sân. Vui lòng thử lại.');
  }
};

// Get user bookings
exports.getUserBookings = async (req, res) => {
  try {
    const maNguoiDung = req.user.maNguoiDung;
    const pool = getPool();

    const result = await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query(`
        SELECT d.MaDonDat, d.NgayDatSan, d.GioBatDau, d.GioKetThuc,
               d.TongTien, d.TrangThaiDon, d.LoaiDonDat,
               cs.TenCumSan, st.TenSan, mt.TenMon
        FROM DonDatSan d
        JOIN SanTap st ON d.MaSan = st.MaSan
        JOIN CumSan cs ON st.MaCumSan = cs.MaCumSan
        JOIN MonTheThao mt ON st.MaMon = mt.MaMon
        WHERE d.MaKhachHang = @maNguoiDung
        ORDER BY d.NgayDatSan DESC, d.GioBatDau DESC
      `);

    sendSuccessResponse(res, 200, 'Lấy danh sách đơn đặt sân thành công', result.recordset);
  } catch (error) {
    console.error('Get bookings error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Cancel booking
exports.cancelBooking = async (req, res) => {
  try {
    const { maDonDat } = req.params;
    const maNguoiDung = req.user.maNguoiDung;
    const pool = getPool();

    const booking = await pool.request()
      .input('maDonDat', sql.Int, maDonDat)
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query('SELECT TrangThaiDon FROM DonDatSan WHERE MaDonDat = @maDonDat AND MaKhachHang = @maNguoiDung');

    if (booking.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy đơn đặt sân');
    }

    // TỐI ƯU: Chỉ cho phép hủy nếu đơn chưa hoàn thành và chưa bị hủy
    const currentStatus = booking.recordset[0].TrangThaiDon;
    if (['HoanThanh', 'DaHuy'].includes(currentStatus)) {
      return sendErrorResponse(res, 400, `Không thể hủy đơn đang ở trạng thái: ${currentStatus}`);
    }

    await pool.request()
      .input('maDonDat', sql.Int, maDonDat)
      .query(`
        UPDATE DonDatSan
        SET TrangThaiDon = 'DaHuy'
        WHERE MaDonDat = @maDonDat
      `);

    sendSuccessResponse(res, 200, 'Hủy đơn đặt sân thành công');
  } catch (error) {
    console.error('Cancel booking error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Add review
exports.addReview = async (req, res) => {
  try {
    const { maDonDat, soSao, noiDung } = req.body;
    const pool = getPool();

    const booking = await pool.request()
      .input('maDonDat', sql.Int, maDonDat)
      .input('maNguoiDung', sql.Int, req.user.maNguoiDung)
      .query('SELECT TrangThaiDon FROM DonDatSan WHERE MaDonDat = @maDonDat AND MaKhachHang = @maNguoiDung');

    if (booking.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy đơn đặt sân');
    }

    // TỐI ƯU: Chỉ cho phép đánh giá nếu sân đã đá xong
    if (booking.recordset[0].TrangThaiDon !== 'HoanThanh') {
      return sendErrorResponse(res, 400, 'Bạn chỉ có thể đánh giá sau khi đã sử dụng sân (Trạng thái: HoanThanh)');
    }

    const result = await pool.request()
      .input('maDonDat', sql.Int, maDonDat)
      .input('soSao', sql.Int, soSao)
      .input('noiDung', sql.NVarChar, noiDung || '')
      .query(`
        INSERT INTO DanhGia (MaDonDat, SoSao, NoiDung)
        OUTPUT inserted.MaDanhGia
        VALUES (@maDonDat, @soSao, @noiDung)
      `);

    sendSuccessResponse(res, 201, 'Gửi đánh giá thành công', { reviewId: result.recordset[0].MaDanhGia });
  } catch (error) {
    console.error('Add review error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};