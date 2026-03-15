  const { getPool, sql } = require('../config/database');
  const { sendSuccessResponse, sendErrorResponse } = require('../utils/validators');
  const cloudinary = require('../config/cloudinary');

  // Upload ảnh cho CumSan hoặc SanTap
exports.uploadImages = async (req, res) => {
  try {
    const { maThucThe, loaiThucThe, laAnhBia } = req.body;
    // loaiThucThe: 'CumSan' hoặc 'SanTap'

    if (!maThucThe || !loaiThucThe) {
      return sendErrorResponse(res, 400, 'Thiếu thông tin maThucThe hoặc loaiThucThe');
    }

    if (!req.files || req.files.length === 0) {
      return sendErrorResponse(res, 400, 'Vui lòng chọn ít nhất 1 ảnh');
    }

    const pool = getPool();

    // Nếu đánh dấu ảnh bìa → reset ảnh bìa cũ trước
    if (laAnhBia === 'true' || laAnhBia === true) {
      await pool.request()
        .input('maThucThe', sql.Int, maThucThe)
        .input('loaiThucThe', sql.VarChar, loaiThucThe)
        .query(`
          UPDATE HinhAnh SET LaAnhBia = 0
          WHERE MaThucThe = @maThucThe AND LoaiThucThe = @loaiThucThe
        `);
    }

    // Kiểm tra đã có ảnh nào chưa (để tự động set ảnh đầu tiên làm ảnh bìa)
    const existingCheck = await pool.request()
      .input('maThucThe', sql.Int, maThucThe)
      .input('loaiThucThe', sql.VarChar, loaiThucThe)
      .query(`
        SELECT COUNT(*) AS TongAnh FROM HinhAnh
        WHERE MaThucThe = @maThucThe AND LoaiThucThe = @loaiThucThe
      `);
    const soAnhHienTai = existingCheck.recordset[0].TongAnh;

    // Insert từng ảnh vào DB
    const insertedImages = [];
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      // Ảnh đầu tiên tự động là ảnh bìa nếu chưa có ảnh nào
      const isAnhBia = (soAnhHienTai === 0 && i === 0) || (laAnhBia === 'true' && i === 0);

      const result = await pool.request()
        .input('maThucThe', sql.Int, maThucThe)
        .input('loaiThucThe', sql.VarChar, loaiThucThe)
        .input('urlHinhAnh', sql.VarChar, file.path) // Cloudinary URL
        .input('laAnhBia', sql.Bit, isAnhBia ? 1 : 0)
        .query(`
          INSERT INTO HinhAnh (MaThucThe, LoaiThucThe, UrlHinhAnh, LaAnhBia)
          OUTPUT inserted.MaHinhAnh, inserted.UrlHinhAnh, inserted.LaAnhBia
          VALUES (@maThucThe, @loaiThucThe, @urlHinhAnh, @laAnhBia)
        `);

      insertedImages.push(result.recordset[0]);
    }

    sendSuccessResponse(res, 201, `Upload ${insertedImages.length} ảnh thành công`, insertedImages);
  } catch (error) {
    console.error('Upload images error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ khi upload ảnh');
  }
};

// Lấy ảnh của CumSan hoặc SanTap
exports.getImages = async (req, res) => {
  try {
    const { maThucThe, loaiThucThe } = req.params;
    const pool = getPool();

    const result = await pool.request()
      .input('maThucThe', sql.Int, maThucThe)
      .input('loaiThucThe', sql.VarChar, loaiThucThe)
      .query(`
        SELECT MaHinhAnh, UrlHinhAnh, LaAnhBia
        FROM HinhAnh
        WHERE MaThucThe = @maThucThe AND LoaiThucThe = @loaiThucThe
        ORDER BY LaAnhBia DESC, MaHinhAnh ASC
      `);

    sendSuccessResponse(res, 200, 'Lấy ảnh thành công', result.recordset);
  } catch (error) {
    console.error('Get images error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Xóa ảnh
exports.deleteImage = async (req, res) => {
  try {
    const { maHinhAnh } = req.params;
    const maChuSan = req.user.maNguoiDung;
    const pool = getPool();

    // Lấy URL để xóa trên Cloudinary + kiểm tra quyền
    const imgResult = await pool.request()
      .input('maHinhAnh', sql.Int, maHinhAnh)
      .input('maChuSan', sql.Int, maChuSan)
      .query(`
        SELECT h.UrlHinhAnh, h.LaAnhBia, h.MaThucThe, h.LoaiThucThe
        FROM HinhAnh h
        LEFT JOIN CumSan cs ON h.MaThucThe = cs.MaCumSan AND h.LoaiThucThe = 'CumSan'
        LEFT JOIN SanTap st ON h.MaThucThe = st.MaSan AND h.LoaiThucThe = 'SanTap'
        LEFT JOIN CumSan cs2 ON st.MaCumSan = cs2.MaCumSan
        WHERE h.MaHinhAnh = @maHinhAnh
          AND (cs.MaChuSan = @maChuSan OR cs2.MaChuSan = @maChuSan)
      `);

    if (imgResult.recordset.length === 0) {
      return sendErrorResponse(res, 403, 'Không tìm thấy ảnh hoặc bạn không có quyền xóa');
    }

    const img = imgResult.recordset[0];

    // Xóa trên Cloudinary
    const urlParts = img.UrlHinhAnh.split('/');
    const publicIdWithExt = urlParts.slice(-2).join('/'); // folder/filename
    const publicId = publicIdWithExt.replace(/\.[^/.]+$/, ''); // bỏ đuôi .jpg
    await cloudinary.uploader.destroy(publicId);

    // Xóa trong DB
    await pool.request()
      .input('maHinhAnh', sql.Int, maHinhAnh)
      .query('DELETE FROM HinhAnh WHERE MaHinhAnh = @maHinhAnh');

    // Nếu xóa ảnh bìa → tự động set ảnh đầu tiên còn lại làm ảnh bìa
    if (img.LaAnhBia) {
      await pool.request()
        .input('maThucThe', sql.Int, img.MaThucThe)
        .input('loaiThucThe', sql.VarChar, img.LoaiThucThe)
        .query(`
          UPDATE TOP(1) HinhAnh SET LaAnhBia = 1
          WHERE MaThucThe = @maThucThe AND LoaiThucThe = @loaiThucThe
        `);
    }

    sendSuccessResponse(res, 200, 'Xóa ảnh thành công');
  } catch (error) {
    console.error('Delete image error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ khi xóa ảnh');
  }
};

// Đặt ảnh bìa
exports.setAnhBia = async (req, res) => {
  try {
    const { maHinhAnh } = req.params;
    const maChuSan = req.user.maNguoiDung;
    const pool = getPool();

    // Lấy thông tin ảnh + kiểm tra quyền
    const imgResult = await pool.request()
      .input('maHinhAnh', sql.Int, maHinhAnh)
      .input('maChuSan', sql.Int, maChuSan)
      .query(`
        SELECT h.MaThucThe, h.LoaiThucThe
        FROM HinhAnh h
        LEFT JOIN CumSan cs ON h.MaThucThe = cs.MaCumSan AND h.LoaiThucThe = 'CumSan'
        LEFT JOIN SanTap st ON h.MaThucThe = st.MaSan AND h.LoaiThucThe = 'SanTap'
        LEFT JOIN CumSan cs2 ON st.MaCumSan = cs2.MaCumSan
        WHERE h.MaHinhAnh = @maHinhAnh
          AND (cs.MaChuSan = @maChuSan OR cs2.MaChuSan = @maChuSan)
      `);

    if (imgResult.recordset.length === 0) {
      return sendErrorResponse(res, 403, 'Không tìm thấy ảnh hoặc bạn không có quyền');
    }

    const { MaThucThe, LoaiThucThe } = imgResult.recordset[0];

    // Reset tất cả ảnh bìa cũ
    await pool.request()
      .input('maThucThe', sql.Int, MaThucThe)
      .input('loaiThucThe', sql.VarChar, LoaiThucThe)
      .query(`UPDATE HinhAnh SET LaAnhBia = 0 WHERE MaThucThe = @maThucThe AND LoaiThucThe = @loaiThucThe`);

    // Set ảnh bìa mới
    await pool.request()
      .input('maHinhAnh', sql.Int, maHinhAnh)
      .query(`UPDATE HinhAnh SET LaAnhBia = 1 WHERE MaHinhAnh = @maHinhAnh`);

    sendSuccessResponse(res, 200, 'Đặt ảnh bìa thành công');
  } catch (error) {
    console.error('Set anh bia error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

  // Get facility owner's facilities
  exports.getOwnerFacilities = async (req, res) => {
    try {
      const maChuSan = req.user.maNguoiDung;
      const pool = getPool();

const result = await pool.request()
  .input('maChuSan', sql.Int, maChuSan)
  .query(`
    SELECT cs.MaCumSan, cs.TenCumSan, cs.DiaChi, cs.TinhThanh,
           cs.DiemDanhGiaTrungBinh, cs.TongSoDanhGia, cs.TrangThaiHoatDong,
           cs.SoDienThoaiLienHe,
           (SELECT TOP 1 UrlHinhAnh FROM HinhAnh 
 WHERE MaThucThe = cs.MaCumSan AND LoaiThucThe = 'CumSan' 
 ORDER BY LaAnhBia DESC, MaHinhAnh ASC) AS UrlHinhAnh,
           COUNT(st.MaSan) AS TongSan
    FROM CumSan cs
    LEFT JOIN SanTap st ON cs.MaCumSan = st.MaCumSan AND st.DaXoa = 0
    WHERE cs.MaChuSan = @maChuSan
    GROUP BY cs.MaCumSan, cs.TenCumSan, cs.DiaChi, cs.TinhThanh,
             cs.DiemDanhGiaTrungBinh, cs.TongSoDanhGia, cs.TrangThaiHoatDong, cs.SoDienThoaiLienHe
  `);

      sendSuccessResponse(res, 200, 'Lấy danh sách sân của bạn thành công', result.recordset);
    } catch (error) {
      console.error('Get owner facilities error:', error);
      sendErrorResponse(res, 500, 'Lỗi máy chủ');
    }
  };

  // Get facility details for owner
  exports.getOwnerFacilityDetails = async (req, res) => {
    try {
      const { maCumSan } = req.params;
      const maChuSan = req.user.maNguoiDung;
      const pool = getPool();

      const facilityCheck = await pool.request()
        .input('maCumSan', sql.Int, maCumSan)
        .input('maChuSan', sql.Int, maChuSan)
        .query('SELECT MaCumSan FROM CumSan WHERE MaCumSan = @maCumSan AND MaChuSan = @maChuSan');

      if (facilityCheck.recordset.length === 0) {
        return sendErrorResponse(res, 403, 'Bạn không có quyền truy cập cụm sân này');
      }

      const facility = await pool.request()
        .input('maCumSan', sql.Int, maCumSan)
        .query(`SELECT * FROM CumSan WHERE MaCumSan = @maCumSan`);

      const courts = await pool.request()
        .input('maCumSan', sql.Int, maCumSan)
        .query(`
          SELECT st.MaSan, st.TenSan, mt.TenMon, st.TrangThaiSan
          FROM SanTap st
          JOIN MonTheThao mt ON st.MaMon = mt.MaMon
          WHERE st.MaCumSan = @maCumSan AND st.DaXoa = 0
        `);

      const prices = await pool.request()
        .input('maCumSan', sql.Int, maCumSan)
        .query(`
          SELECT bg.MaBangGia, st.TenSan, bg.GioBatDau, bg.GioKetThuc, bg.GiaTien
          FROM BangGiaKhungGio bg
          JOIN SanTap st ON bg.MaSan = st.MaSan
          WHERE st.MaCumSan = @maCumSan
          ORDER BY st.MaSan, bg.GioBatDau
        `);

      sendSuccessResponse(res, 200, 'Lấy chi tiết sân thành công', {
        facility: facility.recordset[0],
        courts: courts.recordset,
        prices: prices.recordset
      });
    } catch (error) {
      console.error('Get owner facility details error:', error);
      sendErrorResponse(res, 500, 'Lỗi máy chủ');
    }
  };

  // File: backend/controllers/facilityOwnerController.js

exports.updateFacilityInfo = async (req, res) => {
  try {
    const { maCumSan } = req.params;
    
    // 1. Destructuring rõ ràng để tránh lỗi ReferenceError
    const { 
      tenCumSan, 
      diaChi, 
      quanHuyen, 
      tinhThanh, 
      gioMoCua, 
      gioDongCua, 
      moTa, 
      soDienThoaiLienHe 
    } = req.body;

    const maChuSan = req.user.maNguoiDung;
    const pool = getPool();

    // 2. Kiểm tra quyền sở hữu
    const facilityCheck = await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .input('maChuSan', sql.Int, maChuSan)
      .query('SELECT MaCumSan FROM CumSan WHERE MaCumSan = @maCumSan AND MaChuSan = @maChuSan');

    if (facilityCheck.recordset.length === 0) {
      return sendErrorResponse(res, 403, 'Bạn không có quyền cập nhật cụm sân này');
    }

    // 3. Thực hiện UPDATE (Đã thêm đầy đủ QuanHuyen và TinhThanh vào SET)
    await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .input('tenCumSan', sql.NVarChar, tenCumSan)
      .input('diaChi', sql.NVarChar, diaChi)
      .input('quanHuyen', sql.NVarChar, quanHuyen || null)
      .input('tinhThanh', sql.NVarChar, tinhThanh || null)
      .input('gioMoCua', sql.VarChar, gioMoCua) 
      .input('gioDongCua', sql.VarChar, gioDongCua)
      .input('moTa', sql.NVarChar, moTa || null)
      .input('soDienThoaiLienHe', sql.VarChar, soDienThoaiLienHe || null)
      .query(`
        UPDATE CumSan
        SET TenCumSan = @tenCumSan, 
            DiaChi = @diaChi, 
            QuanHuyen = @quanHuyen,
            TinhThanh = @tinhThanh,
            GioMoCua = @gioMoCua,
            GioDongCua = @gioDongCua, 
            MoTa = @moTa, 
            SoDienThoaiLienHe = @soDienThoaiLienHe
        WHERE MaCumSan = @maCumSan
      `);

    sendSuccessResponse(res, 200, 'Cập nhật thông tin sân thành công');
  } catch (error) {
    console.error('Update facility info error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ: ' + error.message);
  }
};

  // Add price slot (ĐÃ VÁ LỖI BẢO MẬT IDOR)
  exports.addPriceSlot = async (req, res) => {
    try {
      const { maSan, gioBatDau, gioKetThuc, giaTien } = req.body;
      const maChuSan = req.user.MaNguoiDung;
      const pool = getPool();

      if (!maSan || !gioBatDau || !gioKetThuc || !giaTien || giaTien <= 0) {
        return sendErrorResponse(res, 400, 'Dữ liệu không hợp lệ');
      }

      // Kiểm tra bảo mật: Sân này có thuộc về Chủ sân đang đăng nhập không?
      const checkOwnership = await pool.request()
        .input('maSan', sql.Int, maSan)
        .input('maChuSan', sql.Int, maChuSan)
        .query(`
          SELECT 1 FROM SanTap st 
          JOIN CumSan cs ON st.MaCumSan = cs.MaCumSan 
          WHERE st.MaSan = @maSan AND cs.MaChuSan = @maChuSan
        `);

      if (checkOwnership.recordset.length === 0) {
        return sendErrorResponse(res, 403, 'Bạn không có quyền cấu hình giá cho sân này');
      }

      const result = await pool.request()
        .input('maSan', sql.Int, maSan)
        .input('gioBatDau', sql.Time, gioBatDau)
        .input('gioKetThuc', sql.Time, gioKetThuc)
        .input('giaTien', sql.Decimal(18, 2), giaTien)
        .query(`
          INSERT INTO BangGiaKhungGio (MaSan, GioBatDau, GioKetThuc, GiaTien)
          OUTPUT inserted.MaBangGia
          VALUES (@maSan, @gioBatDau, @gioKetThuc, @giaTien)
        `);

      sendSuccessResponse(res, 201, 'Thêm khung giá thành công', {
        maBangGia: result.recordset[0].MaBangGia
      });
    } catch (error) {
      console.error('Add price slot error:', error);
      sendErrorResponse(res, 500, 'Lỗi máy chủ');
    }
  };

  // Update price (ĐÃ VÁ LỖI BẢO MẬT IDOR)
  exports.updatePrice = async (req, res) => {
    try {
      const { maBangGia } = req.params;
      const { giaTien } = req.body;
      const maChuSan = req.user.maNguoiDung;

      if (!giaTien || giaTien <= 0) {
        return sendErrorResponse(res, 400, 'Giá tiền không hợp lệ');
      }

      const pool = getPool();

      // Kiểm tra bảo mật: Bảng giá này có thuộc về cụm sân của Chủ sân này không?
      const checkOwnership = await pool.request()
        .input('maBangGia', sql.Int, maBangGia)
        .input('maChuSan', sql.Int, maChuSan)
        .query(`
          SELECT 1 FROM BangGiaKhungGio bg 
          JOIN SanTap st ON bg.MaSan = st.MaSan 
          JOIN CumSan cs ON st.MaCumSan = cs.MaCumSan 
          WHERE bg.MaBangGia = @maBangGia AND cs.MaChuSan = @maChuSan
        `);

      if (checkOwnership.recordset.length === 0) {
        return sendErrorResponse(res, 403, 'Bạn không có quyền thay đổi khung giá này');
      }

      await pool.request()
        .input('maBangGia', sql.Int, maBangGia)
        .input('giaTien', sql.Decimal(18, 2), giaTien)
        .query(`
          UPDATE BangGiaKhungGio
          SET GiaTien = @giaTien
          WHERE MaBangGia = @maBangGia
        `);

      sendSuccessResponse(res, 200, 'Cập nhật giá thành công');
    } catch (error) {
      console.error('Update price error:', error);
      sendErrorResponse(res, 500, 'Lỗi máy chủ');
    }
  };

  // Get bookings for owner's facility
  exports.getOwnerBookings = async (req, res) => {
    try {
      const { maCumSan, ngayTu, ngayDen } = req.query;
      const maChuSan = req.user.maNguoiDung;
      const pool = getPool();
      let request = pool.request();

      let query = `
        SELECT d.MaDonDat, d.NgayDatSan, d.GioBatDau, d.GioKetThuc,
              d.TongTien, d.TrangThaiDon, cs.TenCumSan, st.TenSan,
              nd.HoTen, nd.SoDienThoai, nd.Email
        FROM DonDatSan d
        JOIN SanTap st ON d.MaSan = st.MaSan
        JOIN CumSan cs ON st.MaCumSan = cs.MaCumSan
        LEFT JOIN NguoiDung nd ON d.MaKhachHang = nd.MaNguoiDung
        WHERE cs.MaChuSan = @maChuSan
      `;
      request.input('maChuSan', sql.Int, maChuSan);

      if (maCumSan) {
        query += ` AND cs.MaCumSan = @maCumSan`;
        request.input('maCumSan', sql.Int, maCumSan);
      }

      if (ngayTu) {
        query += ` AND d.NgayDatSan >= @ngayTu`;
        request.input('ngayTu', sql.Date, ngayTu);
      }

      if (ngayDen) {
        query += ` AND d.NgayDatSan <= @ngayDen`;
        request.input('ngayDen', sql.Date, ngayDen);
      }

      query += ` ORDER BY d.NgayDatSan DESC, d.GioBatDau DESC`;

      const result = await request.query(query);

      sendSuccessResponse(res, 200, 'Lấy danh sách đơn đặt thành công', result.recordset);
    } catch (error) {
      console.error('Get owner bookings error:', error);
      sendErrorResponse(res, 500, 'Lỗi máy chủ');
    }
  };

  // Get revenue for owner (ĐÃ SỬA LẠI LOGIC TÍNH DOANH THU)
  exports.getOwnerRevenue = async (req, res) => {
    try {
      const { thang, nam } = req.query;
      const maChuSan = req.user.maNguoiDung;
      const currentDate = new Date();
      const month = parseInt(thang) || currentDate.getMonth() + 1;
      const year = parseInt(nam) || currentDate.getFullYear();

      const pool = getPool();

      // 1. Lấy chi tiết doanh thu từ Stored Procedure (nếu có)
      const result = await pool.request()
        .input('maChuSan', sql.Int, maChuSan)
        .input('thang', sql.Int, month)
        .input('nam', sql.Int, year)
        .query(`EXECUTE sp_ThongKeDoanhThu @maChuSan, @thang, @nam`);

      // 2. Tối ưu thống kê tổng quan (Tách biệt Doanh thu thực tế vs Tiền Hủy)
      const totalResult = await pool.request()
        .input('maChuSan', sql.Int, maChuSan)
        .input('thang', sql.Int, month)
        .input('nam', sql.Int, year)
        .query(`
          SELECT
            COUNT(d.MaDonDat) AS TongSoDon,
            SUM(CASE WHEN d.TrangThaiDon IN ('DaXacNhan', 'HoanThanh') THEN d.TongTien ELSE 0 END) AS DoanhThuThucTe,
            SUM(CASE WHEN d.TrangThaiDon = 'DaHuy' THEN d.TongTien ELSE 0 END) AS GiaTriDonHuy
          FROM DonDatSan d
          JOIN SanTap s ON d.MaSan = s.MaSan
          JOIN CumSan cs ON s.MaCumSan = cs.MaCumSan
          WHERE cs.MaChuSan = @maChuSan
            AND MONTH(d.NgayDatSan) = @thang
            AND YEAR(d.NgayDatSan) = @nam
        `);

      sendSuccessResponse(res, 200, 'Lấy doanh thu thành công', {
        month,
        year,
        details: result.recordset,
        total: totalResult.recordset[0]
      });
    } catch (error) {
      console.error('Get owner revenue error:', error);
      sendErrorResponse(res, 500, 'Lỗi máy chủ');
    }
  };
  // Dashboard Stats
  exports.getDashboardStats = async (req, res) => {
    try {
      const maChuSan = req.user.maNguoiDung;
      const pool = getPool();

      const result = await pool.request()
        .input('maChuSan', sql.Int, maChuSan)
        .query(`
          SELECT 
            (SELECT COUNT(MaCumSan) 
            FROM CumSan 
            WHERE MaChuSan = @maChuSan AND TrangThaiHoatDong = 'DangHoatDong') AS TongSoCoSo,
            
            (SELECT COUNT(s.MaSan) 
            FROM SanTap s 
            INNER JOIN CumSan c ON s.MaCumSan = c.MaCumSan 
            WHERE c.MaChuSan = @maChuSan AND s.DaXoa = 0 AND c.TrangThaiHoatDong = 'DangHoatDong') AS TongSoSan,

            (SELECT COUNT(d.MaDonDat) 
            FROM DonDatSan d 
            INNER JOIN SanTap s ON d.MaSan = s.MaSan 
            INNER JOIN CumSan c ON s.MaCumSan = c.MaCumSan 
            WHERE c.MaChuSan = @maChuSan AND d.TrangThaiDon <> 'DaHuy') AS TongDonDat,

            (SELECT ISNULL(SUM(d.TongTien), 0) 
            FROM DonDatSan d
            INNER JOIN SanTap s ON d.MaSan = s.MaSan
            INNER JOIN CumSan c ON s.MaCumSan = c.MaCumSan
            WHERE c.MaChuSan = @maChuSan AND d.TrangThaiDon = 'HoanThanh') AS TongDoanhThu
        `);

      const stats = result.recordset[0];
      sendSuccessResponse(res, 200, 'Lấy thống kê thành công', {
        tongSoCoSo: stats.TongSoCoSo,
        tongSoSan: stats.TongSoSan,
        tongDonDat: stats.TongDonDat,
        tongDoanhThu: stats.TongDoanhThu
      });
    } catch (error) {
      console.error('Lỗi khi lấy dashboard stats:', error);
      sendErrorResponse(res, 500, 'Lỗi máy chủ khi lấy dữ liệu thống kê');
    }
  };

  // Thêm CumSan mới
// Thêm CumSan mới (Bản đầy đủ không lỗi)
exports.createFacility = async (req, res) => {
  try {
    const maChuSan = req.user.maNguoiDung;
    const { 
      tenCumSan, 
      diaChi, 
      quanHuyen, 
      tinhThanh, 
      gioMoCua, 
      gioDongCua, 
      moTa, 
      soDienThoaiLienHe 
    } = req.body;

    // Kiểm tra các trường bắt buộc
    if (!tenCumSan || !diaChi || !tinhThanh || !gioMoCua || !gioDongCua) {
      return sendErrorResponse(res, 400, 'Vui lòng nhập đầy đủ thông tin bắt buộc');
    }

    const pool = getPool();
    const result = await pool.request()
      .input('maChuSan', sql.Int, maChuSan)
      .input('tenCumSan', sql.NVarChar, tenCumSan)
      .input('diaChi', sql.NVarChar, diaChi)
      .input('quanHuyen', sql.NVarChar, quanHuyen || null)
      .input('tinhThanh', sql.NVarChar, tinhThanh)
      .input('gioMoCua', sql.VarChar, gioMoCua)
      .input('gioDongCua', sql.VarChar, gioDongCua)
      .input('moTa', sql.NVarChar, moTa || null)
      .input('sdt', sql.VarChar, soDienThoaiLienHe || null)
      .query(`
        INSERT INTO CumSan (
          MaChuSan, TenCumSan, DiaChi, QuanHuyen, TinhThanh, 
          GioMoCua, GioDongCua, MoTa, SoDienThoaiLienHe, TrangThaiHoatDong
        )
        OUTPUT inserted.MaCumSan
        VALUES (
          @maChuSan, @tenCumSan, @diaChi, @quanHuyen, @tinhThanh, 
          @gioMoCua, @gioDongCua, @moTa, @sdt, 'DangHoatDong'
        )
      `);

    sendSuccessResponse(res, 201, 'Tạo cụm sân thành công', {
      maCumSan: result.recordset[0].MaCumSan
    });
  } catch (error) {
    console.error('Create facility error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ khi tạo cụm sân: ' + error.message);
  }
};
// Thêm SanTap vào CumSan
exports.createCourt = async (req, res) => {
  try {
    const maChuSan = req.user.maNguoiDung;
    const { maCumSan, maMon, tenSan } = req.body;

    if (!maCumSan || !maMon || !tenSan) {
      return sendErrorResponse(res, 400, 'Vui lòng nhập đầy đủ thông tin');
    }

    const pool = getPool();

    // Kiểm tra cụm sân có thuộc chủ sân này không
    const check = await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .input('maChuSan', sql.Int, maChuSan)
      .query('SELECT MaCumSan FROM CumSan WHERE MaCumSan = @maCumSan AND MaChuSan = @maChuSan');

    if (check.recordset.length === 0) {
      return sendErrorResponse(res, 403, 'Bạn không có quyền thêm sân vào cụm sân này');
    }

    const result = await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .input('maMon', sql.Int, maMon)
      .input('tenSan', sql.NVarChar, tenSan)
      .query(`
        INSERT INTO SanTap (MaCumSan, MaMon, TenSan, TrangThaiSan, DaXoa)
        OUTPUT inserted.MaSan
        VALUES (@maCumSan, @maMon, @tenSan, 'SanTrong', 0)
      `);

    sendSuccessResponse(res, 201, 'Thêm sân tập thành công', {
      maSan: result.recordset[0].MaSan
    });
  } catch (error) {
    console.error('Create court error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ khi thêm sân tập');
  }
};

// Lấy danh sách môn thể thao (cho dropdown)
exports.getSports = async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request().query('SELECT MaMon, TenMon FROM MonTheThao');
    sendSuccessResponse(res, 200, 'Lấy danh sách môn thể thao thành công', result.recordset);
  } catch (error) {
    console.error('Get sports error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Xóa mềm SanTap
exports.deleteCourt = async (req, res) => {
  try {
    const { maSan } = req.params;
    const maChuSan = req.user.maNguoiDung;
    const pool = getPool();

    const check = await pool.request()
      .input('maSan', sql.Int, maSan)
      .input('maChuSan', sql.Int, maChuSan)
      .query(`
        SELECT st.MaSan FROM SanTap st
        JOIN CumSan cs ON st.MaCumSan = cs.MaCumSan
        WHERE st.MaSan = @maSan AND cs.MaChuSan = @maChuSan
      `);

    if (check.recordset.length === 0) {
      return sendErrorResponse(res, 403, 'Bạn không có quyền xóa sân này');
    }

    await pool.request()
      .input('maSan', sql.Int, maSan)
      .query('UPDATE SanTap SET DaXoa = 1 WHERE MaSan = @maSan');

    sendSuccessResponse(res, 200, 'Xóa sân thành công');
  } catch (error) {
    console.error('Delete court error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Xóa cụm sân
exports.deleteFacility = async (req, res) => {
  try {
    const { maCumSan } = req.params;
    const maChuSan = req.user.maNguoiDung;
    const pool = getPool();

    // Kiểm tra quyền sở hữu trước khi xóa
    const check = await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .input('maChuSan', sql.Int, maChuSan)
      .query('SELECT MaCumSan FROM CumSan WHERE MaCumSan = @maCumSan AND MaChuSan = @maChuSan');

    if (check.recordset.length === 0) {
      return sendErrorResponse(res, 403, 'Bạn không có quyền xóa cụm sân này');
    }

    // Thực hiện xóa (Xóa các sân tập liên quan trước hoặc dùng ON DELETE CASCADE trong DB)
    await pool.request()
       await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .query(`
        -- A. Xóa ảnh của các Sân tập thuộc cụm sân này
        DELETE FROM HinhAnh 
        WHERE LoaiThucThe = 'SanTap' 
        AND MaThucThe IN (SELECT MaSan FROM SanTap WHERE MaCumSan = @maCumSan);

        -- B. Xóa ảnh của chính Cụm sân này
        DELETE FROM HinhAnh 
        WHERE LoaiThucThe = 'CumSan' AND MaThucThe = @maCumSan;

        -- C. Xóa bảng giá của các sân tập thuộc cụm này
        DELETE FROM BangGiaKhungGio 
        WHERE MaSan IN (SELECT MaSan FROM SanTap WHERE MaCumSan = @maCumSan);

        -- D. Xóa các sân tập thuộc cụm này
        DELETE FROM SanTap WHERE MaCumSan = @maCumSan;

        -- E. Cuối cùng mới xóa Cụm sân
        DELETE FROM CumSan WHERE MaCumSan = @maCumSan;
      `);


    sendSuccessResponse(res, 200, 'Xóa cụm sân thành công');
  } catch (error) {
    console.error('Delete facility error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ khi xóa cụm sân');
  }
};

exports.getPricesByCourt = async (req, res) => {
  try {
    const { maSan } = req.params;
    const pool = getPool();
    const result = await pool.request()
      .input('maSan', sql.Int, maSan)
      .query('SELECT * FROM BangGiaKhungGio WHERE MaSan = @maSan ORDER BY GioBatDau');
    sendSuccessResponse(res, 200, 'OK', result.recordset);
  } catch (error) {
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

exports.deletePrice = async (req, res) => {
  try {
    const { maBangGia } = req.params;
    const pool = getPool();
    await pool.request()
      .input('maBangGia', sql.Int, maBangGia)
      .query('DELETE FROM BangGiaKhungGio WHERE MaBangGia = @maBangGia');
    sendSuccessResponse(res, 200, 'Đã xóa khung giờ');
  } catch (error) {
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};
// Lấy giá theo sân
exports.getPricesByCourt = async (req, res) => {
  try {
    const { maSan } = req.params;
    const pool = getPool();
    const result = await pool.request()
      .input('maSan', sql.Int, maSan)
      .query('SELECT * FROM BangGiaKhungGio WHERE MaSan = @maSan ORDER BY GioBatDau');
    sendSuccessResponse(res, 200, 'OK', result.recordset);
  } catch (error) {
    console.error('getPricesByCourt error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Xóa khung giờ
exports.deletePrice = async (req, res) => {
  try {
    const { maBangGia } = req.params;
    const pool = getPool();
    await pool.request()
      .input('maBangGia', sql.Int, maBangGia)
      .query('DELETE FROM BangGiaKhungGio WHERE MaBangGia = @maBangGia');
    sendSuccessResponse(res, 200, 'Đã xóa khung giờ');
  } catch (error) {
    console.error('deletePrice error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};