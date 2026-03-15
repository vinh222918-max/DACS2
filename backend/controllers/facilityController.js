const { getPool, sql } = require('../config/database');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/validators');

// Get all facilities
exports.getAllFacilities = async (req, res) => {
  try {
    const { tinhThanh, quanHuyen, monTheThao, page = 1, limit = 10 } = req.query;
    const pool = getPool();
    let request = pool.request();

    let query = `
      SELECT cs.MaCumSan, cs.TenCumSan, cs.DiaChi, cs.QuanHuyen, cs.TinhThanh,
             cs.GioMoCua, cs.GioDongCua, cs.DiemDanhGiaTrungBinh, cs.TongSoDanhGia,
             COUNT(DISTINCT st.MaSan) AS TongSan,
             (
               SELECT TOP 1 ha.UrlHinhAnh
               FROM HinhAnh ha
               WHERE ha.LoaiThucThe = 'CumSan'
                 AND ha.MaThucThe = cs.MaCumSan
                 AND ha.LaAnhBia = 1
             ) AS UrlHinhAnh
      FROM CumSan cs
      LEFT JOIN SanTap st ON cs.MaCumSan = st.MaCumSan AND st.DaXoa = 0
      WHERE cs.TrangThaiHoatDong = 'DangHoatDong'
    `;

    if (tinhThanh) {
      query += ` AND cs.TinhThanh LIKE @tinhThanh`;
      request.input('tinhThanh', sql.NVarChar, `%${tinhThanh}%`);
    }
    if (quanHuyen) {
      query += ` AND cs.QuanHuyen LIKE @quanHuyen`;
      request.input('quanHuyen', sql.NVarChar, `%${quanHuyen}%`);
    }
    if (monTheThao) {
      query += `
        AND cs.MaCumSan IN (
          SELECT DISTINCT st2.MaCumSan
          FROM SanTap st2
          INNER JOIN MonTheThao mt ON st2.MaMon = mt.MaMon
          WHERE mt.TenMon LIKE @monTheThao AND st2.DaXoa = 0
        )
      `;
      request.input('monTheThao', sql.NVarChar, `%${monTheThao}%`);
    }

    query += `
      GROUP BY cs.MaCumSan, cs.TenCumSan, cs.DiaChi, cs.QuanHuyen, cs.TinhThanh,
               cs.GioMoCua, cs.GioDongCua, cs.DiemDanhGiaTrungBinh, cs.TongSoDanhGia
      ORDER BY cs.DiemDanhGiaTrungBinh DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    request.input('offset', sql.Int, offset);
    request.input('limit', sql.Int, parseInt(limit));

    const result = await request.query(query);

    sendSuccessResponse(res, 200, 'Lấy danh sách cụm sân thành công', {
      data: result.recordset,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Get facilities error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Get facility details
exports.getFacilityDetails = async (req, res) => {
  try {
    const { maCumSan } = req.params;
    const pool = getPool();

    const facility = await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .query(`
        SELECT cs.*, nd.HoTen as TenChuSan
        FROM CumSan cs
        LEFT JOIN NguoiDung nd ON cs.MaChuSan = nd.MaNguoiDung
        WHERE cs.MaCumSan = @maCumSan
      `);

    if (facility.recordset.length === 0) {
      return sendErrorResponse(res, 404, 'Không tìm thấy cụm sân');
    }

    const courts = await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .query(`
        SELECT st.MaSan, st.TenSan, mt.TenMon, st.TrangThaiSan
        FROM SanTap st
        JOIN MonTheThao mt ON st.MaMon = mt.MaMon
        WHERE st.MaCumSan = @maCumSan AND st.DaXoa = 0
      `);

    const images = await pool.request()
      .input('maThucThe', sql.Int, maCumSan)
      .input('loaiThucThe', sql.VarChar, 'CumSan')
      .query(`
        SELECT MaHinhAnh, UrlHinhAnh, LaAnhBia
        FROM HinhAnh
        WHERE MaThucThe = @maThucThe AND LoaiThucThe = @loaiThucThe
      `);

    sendSuccessResponse(res, 200, 'Lấy chi tiết sân thành công', {
      facility: facility.recordset[0],
      courts: courts.recordset,
      images: images.recordset
    });
  } catch (error) {
    console.error('Get facility details error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// Get available time slots
exports.getAvailableSlots = async (req, res) => {
  try {
    const { maSan, ngayDatSan } = req.query;

    if (!maSan || !ngayDatSan) {
      return sendErrorResponse(res, 400, 'Vui lòng cung cấp mã sân và ngày đặt sân');
    }

    const pool = getPool();

    const priceSlots = await pool.request()
      .input('maSan', sql.Int, maSan)
      .query(`
        SELECT MaBangGia, GioBatDau, GioKetThuc, GiaTien
        FROM BangGiaKhungGio
        WHERE MaSan = @maSan
        ORDER BY GioBatDau
      `);

    const bookings = await pool.request()
      .input('maSan', sql.Int, maSan)
      .input('ngayDatSan', sql.Date, ngayDatSan)
      .query(`
        SELECT GioBatDau, GioKetThuc
        FROM DonDatSan
        WHERE MaSan = @maSan
          AND NgayDatSan = @ngayDatSan
          AND TrangThaiDon IN ('DangGiuCho', 'ChoDuyet', 'DaXacNhan')
      `);

    const timeToMinutes = (timeValue) => {
      if (!timeValue) return 0;
      const dateObj = new Date(timeValue);
      return dateObj.getUTCHours() * 60 + dateObj.getUTCMinutes();
    };

    const availableSlots = priceSlots.recordset.filter(slot => {
      const slotStart = timeToMinutes(slot.GioBatDau);
      const slotEnd = timeToMinutes(slot.GioKetThuc);

      const isBooked = bookings.recordset.some(booking => {
        const bookingStart = timeToMinutes(booking.GioBatDau);
        const bookingEnd = timeToMinutes(booking.GioKetThuc);
        return slotStart < bookingEnd && slotEnd > bookingStart;
      });

      return !isBooked;
    });

    sendSuccessResponse(res, 200, 'Lấy danh sách giờ trống thành công', availableSlots);
  } catch (error) {
    console.error('Get available slots error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};