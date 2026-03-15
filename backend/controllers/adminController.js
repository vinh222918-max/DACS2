const { getPool, sql } = require('../config/database');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/validators');

// ─────────────────────────────────────────────────────────────
// HELPER: Ghi nhật ký hệ thống
// Dùng nội bộ, không throw để tránh crash request chính
// ─────────────────────────────────────────────────────────────
const ghiNhatKy = async ({ maNguoiDung = null, hanhDong, bangBiAnhHuong = null, maDuLieuBiAnhHuong = null, giaTriCu = null, giaTriMoi = null }) => {
  try {
    const pool = getPool();
    await pool.request()
      .input('MaNguoiDung',    sql.Int,      maNguoiDung)
      .input('HanhDong',       sql.NVarChar,  hanhDong)
      .input('BangBiAnhHuong', sql.NVarChar,  bangBiAnhHuong)
      .input('MaDuLieuBiAnhHuong',  sql.NVarChar,  maDuLieuBiAnhHuong ? String(maDuLieuBiAnhHuong) : null)
      .input('GiaTriCu',       sql.NVarChar,  giaTriCu  != null ? JSON.stringify(giaTriCu)  : null)
      .input('GiaTriMoi',      sql.NVarChar,  giaTriMoi != null ? JSON.stringify(giaTriMoi) : null)
      .query(`
        INSERT INTO NhatKyHeThong
          (MaNguoiDung, HanhDong, BangBiAnhHuong, MaDuLieuBiAnhHuong, GiaTriCu, GiaTriMoi, ThoiGian)
        VALUES
          (@MaNguoiDung, @HanhDong, @BangBiAnhHuong, @MaDuLieuBiAnhHuong, @GiaTriCu, @GiaTriMoi, GETDATE())
      `);
  } catch (err) {
    console.error('[NhatKy] Lỗi ghi nhật ký:', err.message);
  }
};

// ─────────────────────────────────────────────────────────────
// Get system statistics
// ─────────────────────────────────────────────────────────────
exports.getSystemStats = async (req, res) => {
  try {
    const pool = getPool();
    const stats = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM NguoiDung WHERE DaXoa = 0) AS TongNguoiDung,
        (SELECT COUNT(*) FROM CumSan WHERE TrangThaiHoatDong = 'DangHoatDong') AS TongSan,
        (SELECT COUNT(*) FROM DonDatSan WHERE MONTH(NgayDatSan) = MONTH(GETDATE())) AS DonDatThangNay,
        (SELECT ISNULL(SUM(SoTien), 0) FROM ThanhToan WHERE TrangThaiGiaoDich = 'ThanhCong') AS DoanhThuTong,
        (SELECT AVG(CAST(DiemDanhGiaTrungBinh AS DECIMAL(3,1))) FROM CumSan) AS DiemDanhGiaTrungBinh
    `);
    sendSuccessResponse(res, 200, 'Lấy thống kê hệ thống thành công', stats.recordset[0]);
  } catch (error) {
    console.error('Get system stats error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// ─────────────────────────────────────────────────────────────
// Get all users
// ─────────────────────────────────────────────────────────────
exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const pool   = getPool();
    const offset = (page - 1) * limit;

    let query   = `SELECT MaNguoiDung, HoTen, Email, SoDienThoai, MaVaiTro, NgayTaoTaiKhoan, SoDuVi,TrangThaiTaiKhoan
                   FROM NguoiDung WHERE DaXoa = 0`;
    let request = pool.request();

    if (search) {
      query += ` AND (HoTen LIKE @search OR Email LIKE @search OR SoDienThoai LIKE @search)`;
      request.input('search', sql.NVarChar, `%${search}%`);
    }
    query += ` ORDER BY NgayTaoTaiKhoan DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;
    request.input('offset', sql.Int, offset);
    request.input('limit',  sql.Int, limit);

    const result      = await request.query(query);
    const countResult = await pool.request().query('SELECT COUNT(*) as total FROM NguoiDung WHERE DaXoa = 0');

    sendSuccessResponse(res, 200, 'Lấy danh sách người dùng thành công', {
      users: result.recordset,
      total: countResult.recordset[0].total,
      page:  parseInt(page),
      limit: parseInt(limit),
    });
  } catch (error) {
    console.error('Get all users error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// ─────────────────────────────────────────────────────────────
// Get all facilities
// ─────────────────────────────────────────────────────────────
exports.getAllFacilitiesAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const pool   = getPool();
    const offset = (page - 1) * limit;

    const result = await pool.request()
      .input('offset', sql.Int, offset)
      .input('limit',  sql.Int, limit)
      .query(`
        SELECT cs.MaCumSan, cs.TenCumSan, cs.DiaChi, cs.TinhThanh,cs.TrangThaiHoatDong,
               nd.HoTen AS TenChuSan, cs.DiemDanhGiaTrungBinh, cs.TongSoDanhGia,
               COUNT(st.MaSan) AS TongSan
        FROM CumSan cs
        LEFT JOIN SanTap st ON cs.MaCumSan = st.MaCumSan AND st.DaXoa = 0
        LEFT JOIN NguoiDung nd ON cs.MaChuSan = nd.MaNguoiDung
        GROUP BY cs.MaCumSan, cs.TenCumSan, cs.DiaChi, cs.TinhThanh, cs.TrangThaiHoatDong,
                 nd.HoTen, cs.DiemDanhGiaTrungBinh, cs.TongSoDanhGia
        ORDER BY cs.MaCumSan DESC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
      `);

    const countResult = await pool.request().query('SELECT COUNT(*) as total FROM CumSan');

    sendSuccessResponse(res, 200, 'Lấy danh sách sân thành công', {
      facilities: result.recordset,
      total: countResult.recordset[0].total,
      page:  parseInt(page),
      limit: parseInt(limit),
    });
  } catch (error) {
    console.error('Get all facilities error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// ─────────────────────────────────────────────────────────────
// Get revenue report
// ─────────────────────────────────────────────────────────────
exports.getRevenueReport = async (req, res) => {
  try {
    const { thang, nam } = req.query;
    const currentDate = new Date();
    const month = parseInt(thang) || currentDate.getMonth() + 1;
    const year  = parseInt(nam)   || currentDate.getFullYear();
    const pool  = getPool();

    const result = await pool.request()
      .input('thang', sql.Int, month)
      .input('nam',   sql.Int, year)
      .query(`
        SELECT cs.TenCumSan, nd.HoTen AS ChuSan,
               COUNT(d.MaDonDat) AS TongDon,
               SUM(d.TongTien) AS TongDoanhThu,
               SUM(CASE WHEN d.TrangThaiDon = 'DaHuy' THEN d.TongTien ELSE 0 END) AS TienHuy
        FROM DonDatSan d
        JOIN SanTap s  ON d.MaSan    = s.MaSan
        JOIN CumSan cs ON s.MaCumSan = cs.MaCumSan
        JOIN NguoiDung nd ON cs.MaChuSan = nd.MaNguoiDung
        WHERE MONTH(d.NgayDatSan) = @thang AND YEAR(d.NgayDatSan) = @nam
        GROUP BY cs.TenCumSan, nd.HoTen
        ORDER BY TongDoanhThu DESC
      `);

    const totalResult = await pool.request()
      .input('thang', sql.Int, month)
      .input('nam',   sql.Int, year)
      .query(`
        SELECT ISNULL(SUM(d.TongTien), 0) AS TongDoanhThu, COUNT(d.MaDonDat) AS TongDon
        FROM DonDatSan d
        WHERE MONTH(d.NgayDatSan) = @thang AND YEAR(d.NgayDatSan) = @nam
          AND d.TrangThaiDon IN ('DaXacNhan', 'HoanThanh')
      `);

    sendSuccessResponse(res, 200, 'Lấy báo cáo doanh thu thành công', {
      month, year,
      details: result.recordset,
      total:   totalResult.recordset[0],
    });
  } catch (error) {
    console.error('Get revenue report error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// ─────────────────────────────────────────────────────────────
// Delete user (soft delete) — ĐÃ THÊM ghiNhatKy
// ─────────────────────────────────────────────────────────────
exports.deleteUser = async (req, res) => {
  try {
    const { maNguoiDung } = req.params;
    const adminId = req.user?.MaNguoiDung || null;
    const pool = getPool();

    // Lấy thông tin trước khi xoá
    const oldData = await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query('SELECT HoTen, Email FROM NguoiDung WHERE MaNguoiDung = @maNguoiDung AND DaXoa = 0');

    if (!oldData.recordset.length) {
      return sendErrorResponse(res, 404, 'Không tìm thấy người dùng');
    }

    await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query('UPDATE NguoiDung SET DaXoa = 1 WHERE MaNguoiDung = @maNguoiDung');

    await ghiNhatKy({
      maNguoiDung:    adminId,
      hanhDong:       'XOA_NGUOI_DUNG',
      bangBiAnhHuong: 'NguoiDung',
      maDuLieuBiAnhHuong:  maNguoiDung,
      giaTriCu:       { hoTen: oldData.recordset[0].HoTen, email: oldData.recordset[0].Email, daXoa: 0 },
      giaTriMoi:      { hoTen: oldData.recordset[0].HoTen, email: oldData.recordset[0].Email, daXoa: 1 },
    });

    sendSuccessResponse(res, 200, 'Xóa người dùng thành công');
  } catch (error) {
    console.error('Delete user error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// ─────────────────────────────────────────────────────────────
// Toggle facility status — ĐÃ THÊM ghiNhatKy
// ─────────────────────────────────────────────────────────────
exports.toggleFacilityStatus = async (req, res) => {
  try {
    const { maCumSan } = req.params;
    const { trangThai } = req.body;
    const adminId = req.user?.MaNguoiDung || null;

    if (!['DangHoatDong', 'TamDong'].includes(trangThai)) {
      return sendErrorResponse(res, 400, 'Trạng thái không hợp lệ');
    }

    const pool = getPool();

    const oldData = await pool.request()
      .input('maCumSan', sql.Int, maCumSan)
      .query('SELECT TenCumSan, TrangThaiHoatDong FROM CumSan WHERE MaCumSan = @maCumSan');

    if (!oldData.recordset.length) {
      return sendErrorResponse(res, 404, 'Không tìm thấy sân');
    }

    await pool.request()
      .input('maCumSan',  sql.Int,     maCumSan)
      .input('trangThai', sql.VarChar, trangThai)
      .query('UPDATE CumSan SET TrangThaiHoatDong = @trangThai WHERE MaCumSan = @maCumSan');

    await ghiNhatKy({
      maNguoiDung:    adminId,
      hanhDong:       trangThai === 'DangHoatDong' ? 'MO_SAN' : 'TAM_DONG_SAN',
      bangBiAnhHuong: 'CumSan',
      maDuLieuBiAnhHuong:  maCumSan,
      giaTriCu:       { trangThai: oldData.recordset[0].TrangThaiHoatDong, tenCumSan: oldData.recordset[0].TenCumSan },
      giaTriMoi:      { trangThai, tenCumSan: oldData.recordset[0].TenCumSan },
    });

    sendSuccessResponse(res, 200, `Cập nhật trạng thái sân thành công (${trangThai})`);
  } catch (error) {
    console.error('Toggle facility status error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// ─────────────────────────────────────────────────────────────
// Get system logs — ĐÃ NÂNG CẤP: thêm filter + join NguoiDung + phân trang
// ─────────────────────────────────────────────────────────────
exports.getSystemLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, hanhDong, tuNgay, denNgay } = req.query;
    const pool   = getPool();
    const offset = (page - 1) * limit;

    const conditions = ['1=1'];
    const request = pool.request()
      .input('offset', sql.Int, offset)
      .input('limit',  sql.Int, limit);

    if (hanhDong) {
      conditions.push('nk.HanhDong = @hanhDong');
      request.input('hanhDong', sql.NVarChar, hanhDong);
    }
    if (tuNgay) {
      conditions.push('nk.ThoiGian >= @tuNgay');
      request.input('tuNgay', sql.DateTime, new Date(tuNgay));
    }
    if (denNgay) {
      conditions.push('nk.ThoiGian <= @denNgay');
      request.input('denNgay', sql.DateTime, new Date(denNgay + 'T23:59:59'));
    }

    const whereClause = conditions.join(' AND ');

    const result = await request.query(`
      SELECT
        nk.MaNhatKy, nk.MaNguoiDung,
        nd.HoTen AS TenNguoiDung, nd.Email,
        nk.HanhDong, nk.BangBiAnhHuong, nk.MaDuLieuBiAnhHuong AS MaDuLieuBiAnh,
        nk.GiaTriCu, nk.GiaTriMoi, nk.ThoiGian
      FROM NhatKyHeThong nk
      LEFT JOIN NguoiDung nd ON nk.MaNguoiDung = nd.MaNguoiDung
      WHERE ${whereClause}
      ORDER BY nk.ThoiGian DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
    `);

    // Đếm tổng — tạo request riêng để tránh duplicate input
    const countReq = pool.request();
    if (hanhDong) countReq.input('hanhDong', sql.NVarChar, hanhDong);
    if (tuNgay)   countReq.input('tuNgay',   sql.DateTime, new Date(tuNgay));
    if (denNgay)  countReq.input('denNgay',  sql.DateTime, new Date(denNgay + 'T23:59:59'));
    const countResult = await countReq.query(`SELECT COUNT(*) AS total FROM NhatKyHeThong nk WHERE ${whereClause}`);
    const total = countResult.recordset[0].total;

    sendSuccessResponse(res, 200, 'Lấy nhật ký hệ thống thành công', {
      logs: result.recordset,
      total,
      page:       parseInt(page),
      limit:      parseInt(limit),
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Get system logs error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// ─────────────────────────────────────────────────────────────
// Get distinct hành động (dùng cho filter dropdown frontend)
// THÊM MỚI — cần đăng ký route bên dưới
// ─────────────────────────────────────────────────────────────
exports.getLogHanhDong = async (req, res) => {
  try {
    const pool   = getPool();
    const result = await pool.request()
      .query('SELECT DISTINCT HanhDong FROM NhatKyHeThong ORDER BY HanhDong');
    sendSuccessResponse(res, 200, 'OK', result.recordset.map(r => r.HanhDong));
  } catch (error) {
    console.error('Get log hanh dong error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

exports.toggleUser = async (req, res) => {
  try {
    const { maNguoiDung } = req.params;
    const adminId = req.user?.MaNguoiDung || null;
    const pool = getPool();

    const userData = await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query('SELECT HoTen, TrangThaiTaiKhoan FROM NguoiDung WHERE MaNguoiDung = @maNguoiDung AND DaXoa = 0');

    if (!userData.recordset.length)
      return sendErrorResponse(res, 404, 'Không tìm thấy người dùng');

    const current = userData.recordset[0].TrangThaiTaiKhoan;
    const newStatus = current === 'HoatDong' ? 'BiKhoa' : 'HoatDong';

    await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .input('trangThai', sql.NVarChar, newStatus)
      .query('UPDATE NguoiDung SET TrangThaiTaiKhoan = @trangThai WHERE MaNguoiDung = @maNguoiDung');

    await ghiNhatKy({
      maNguoiDung: adminId,
      hanhDong: newStatus === 'HoatDong' ? 'MO_KHOA_NGUOI_DUNG' : 'KHOA_NGUOI_DUNG',
      bangBiAnhHuong: 'NguoiDung',
      maDuLieuBiAnh: maNguoiDung,
      giaTriCu:  { trangThai: current },
      giaTriMoi: { trangThai: newStatus },
    });

    sendSuccessResponse(res, 200, newStatus === 'HoatDong' ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản');
  } catch (error) {
    console.error('Toggle user error:', error);
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};


// 1. Lấy danh sách đã xóa mềm
exports.getDeletedUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const pool = getPool();
    const offset = (page - 1) * limit;
    let query = `SELECT MaNguoiDung, HoTen, Email, SoDienThoai, MaVaiTro, NgayTaoTaiKhoan, SoDuVi
                 FROM NguoiDung WHERE DaXoa = 1`;
    let request = pool.request();
    if (search) {
      query += ` AND (HoTen LIKE @search OR Email LIKE @search)`;
      request.input('search', sql.NVarChar, `%${search}%`);
    }
    query += ` ORDER BY NgayTaoTaiKhoan DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;
    request.input('offset', sql.Int, offset);
    request.input('limit',  sql.Int, parseInt(limit));
    const result = await request.query(query);
    const countResult = await pool.request().query('SELECT COUNT(*) as total FROM NguoiDung WHERE DaXoa = 1');
    sendSuccessResponse(res, 200, 'OK', {
      users: result.recordset,
      total: countResult.recordset[0].total,
      page: parseInt(page), limit: parseInt(limit),
    });
  } catch (error) {
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// 2. Khôi phục (DaXoa = 0)
exports.restoreUser = async (req, res) => {
  try {
    const { maNguoiDung } = req.params;
    const pool = getPool();
    await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query('UPDATE NguoiDung SET DaXoa = 0 WHERE MaNguoiDung = @maNguoiDung');
    await ghiNhatKy({ maNguoiDung: req.user?.MaNguoiDung, hanhDong: 'KHOI_PHUC_NGUOI_DUNG',
      bangBiAnhHuong: 'NguoiDung', maDuLieuBiAnh: maNguoiDung,
      giaTriCu: { daXoa: 1 }, giaTriMoi: { daXoa: 0 } });
    sendSuccessResponse(res, 200, 'Đã khôi phục tài khoản');
  } catch (error) {
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};

// 3. Xóa vĩnh viễn khỏi DB
exports.hardDeleteUser = async (req, res) => {
  try {
    const { maNguoiDung } = req.params;
    const pool = getPool();
    await pool.request()
      .input('maNguoiDung', sql.Int, maNguoiDung)
      .query('DELETE FROM NguoiDung WHERE MaNguoiDung = @maNguoiDung AND DaXoa = 1');
    sendSuccessResponse(res, 200, 'Đã xóa vĩnh viễn');
  } catch (error) {
    sendErrorResponse(res, 500, 'Lỗi máy chủ');
  }
};