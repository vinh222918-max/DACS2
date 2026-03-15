// pages/admin/NhatKyHeThong.jsx
import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';

const HANH_DONG_LABEL = {
  DUYET_CHU_SAN:       { label: 'Duyệt chủ sân',       color: '#166534', bg: '#f0fdf4', border: '#a3d4ad' },
  KHOA_NGUOI_DUNG:     { label: 'Khóa người dùng',     color: '#991b1b', bg: '#fef2f2', border: '#fca5a5' },
  MO_KHOA_NGUOI_DUNG:  { label: 'Mở khóa người dùng',  color: '#1e40af', bg: '#eff6ff', border: '#93c5fd' },
  XOA_NGUOI_DUNG:      { label: 'Xóa người dùng',      color: '#7f1d1d', bg: '#fef2f2', border: '#fca5a5' },
  CAP_NHAT_SAN:        { label: 'Cập nhật sân',         color: '#92400e', bg: '#fffbeb', border: '#fcd34d' },
};

const getBadge = (hanhDong) => {
  const cfg = HANH_DONG_LABEL[hanhDong] || { label: hanhDong, color: '#475569', bg: '#f1f5f9', border: '#cbd5e1' };
  return (
    <span style={{
      padding: '3px 10px', borderRadius: 9999, fontSize: 12, fontWeight: 500,
      color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`,
      whiteSpace: 'nowrap',
    }}>
      {cfg.label}
    </span>
  );
};

const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

// ── Component xem diff JSON ──────────────────────────────────────────────────
const JsonDiff = ({ cu, moi }) => {
  const parse = (v) => { try { return JSON.parse(v); } catch { return v; } };
  const old_ = parse(cu);
  const new_ = parse(moi);
  if (!old_ && !new_) return <span style={{ color: '#94a3b8' }}>—</span>;
  return (
    <div style={{ display: 'flex', gap: 8, fontSize: 12 }}>
      {old_ && (
        <pre style={{ background: '#fef2f2', color: '#991b1b', padding: '4px 8px',
          borderRadius: 6, margin: 0, flex: 1, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
          {JSON.stringify(old_, null, 2)}
        </pre>
      )}
      {new_ && (
        <pre style={{ background: '#f0fdf4', color: '#166534', padding: '4px 8px',
          borderRadius: 6, margin: 0, flex: 1, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
          {JSON.stringify(new_, null, 2)}
        </pre>
      )}
    </div>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────
const NhatKyHeThong = () => {
  const [logs, setLogs]         = useState([]);
  const [total, setTotal]       = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading]   = useState(true);
  const [expanded, setExpanded] = useState(null); // MaNhatKy đang mở rộng

  const [filters, setFilters] = useState({
    page: 1, limit: 20,
    hanhDong: '', tuNgay: '', denNgay: '',
  });

  const [hanhDongOptions, setHanhDongOptions] = useState([]);

  // Lấy danh sách loại hành động cho dropdown
  useEffect(() => {
    api.get('/admin/nhat-ky/hanh-dong')
      .then(res => { if (res.success) setHanhDongOptions(res.data); })
      .catch(() => {});
  }, []);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v); });
      const res = await api.get(`/admin/nhat-ky?${params.toString()}`);
      if (res.success) {
        setLogs(res.data.logs);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
      }
    } catch (err) {
      console.error('Lỗi fetch nhật ký:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const setFilter = (key, value) =>
    setFilters(f => ({ ...f, [key]: value, page: key !== 'page' ? 1 : value }));

  return (
    <div style={{ padding: '1.5rem 2rem', marginLeft: '16rem', minHeight: '100vh', background: '#f8fafc' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.375rem', fontWeight: 700, color: '#0f172a' }}>Nhật ký hệ thống</h2>
        <p style={{ fontSize: '0.875rem', color: '#64748b', marginTop: 2 }}>
          Theo dõi toàn bộ hoạt động của admin
        </p>
      </div>

      {/* Filters */}
      <div style={{
        background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12,
        padding: '1rem 1.25rem', marginBottom: '1.25rem',
        display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Hành động</label>
          <select
            value={filters.hanhDong}
            onChange={e => setFilter('hanhDong', e.target.value)}
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #e2e8f0',
              fontSize: 13, background: '#fff', color: '#0f172a', minWidth: 180 }}
          >
            <option value="">Tất cả</option>
            {hanhDongOptions.map(h => (
              <option key={h} value={h}>{HANH_DONG_LABEL[h]?.label || h}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Từ ngày</label>
          <input type="date" value={filters.tuNgay}
            onChange={e => setFilter('tuNgay', e.target.value)}
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 13 }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Đến ngày</label>
          <input type="date" value={filters.denNgay}
            onChange={e => setFilter('denNgay', e.target.value)}
            style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #e2e8f0', fontSize: 13 }}
          />
        </div>

        <button onClick={() => setFilters({ page: 1, limit: 20, hanhDong: '', tuNgay: '', denNgay: '' })}
          style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #e2e8f0',
            background: '#f8fafc', fontSize: 13, cursor: 'pointer', color: '#475569', alignSelf: 'flex-end' }}>
          Đặt lại
        </button>

        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#64748b', alignSelf: 'flex-end' }}>
          {total} bản ghi
        </span>
      </div>

      {/* Table */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc' }}>
              {['Thời gian', 'Người thực hiện', 'Hành động', 'Bảng', 'Mã dữ liệu', 'Chi tiết'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11,
                  fontWeight: 600, color: '#64748b', textTransform: 'uppercase',
                  letterSpacing: '0.04em', borderBottom: '1px solid #e2e8f0' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                Đang tải...
              </td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                Không có nhật ký nào
              </td></tr>
            ) : logs.map((log) => (
              <>
                <tr key={log.MaNhatKy}
                  style={{ borderTop: '1px solid #f1f5f9', cursor: 'pointer' }}
                  onClick={() => setExpanded(expanded === log.MaNhatKy ? null : log.MaNhatKy)}
                >
                  <td style={{ padding: '10px 16px', color: '#475569', whiteSpace: 'nowrap' }}>
                    {formatDate(log.ThoiGian)}
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    {log.TenNguoiDung
                      ? <><div style={{ fontWeight: 500 }}>{log.TenNguoiDung}</div>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>{log.Email}</div></>
                      : <span style={{ color: '#94a3b8' }}>Hệ thống</span>
                    }
                  </td>
                  <td style={{ padding: '10px 16px' }}>{getBadge(log.HanhDong)}</td>
                  <td style={{ padding: '10px 16px', color: '#64748b' }}>{log.BangBiAnhHuong || '—'}</td>
                  <td style={{ padding: '10px 16px', color: '#64748b', fontFamily: 'monospace' }}>
                    {log.MaDuLieuBiAnh || '—'}
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    {(log.GiaTriCu || log.GiaTriMoi) && (
                      <span style={{ fontSize: 12, color: '#2563eb' }}>
                        {expanded === log.MaNhatKy ? '▲ Ẩn' : '▼ Xem'}
                      </span>
                    )}
                  </td>
                </tr>

                {/* Row mở rộng - hiện diff */}
                {expanded === log.MaNhatKy && (log.GiaTriCu || log.GiaTriMoi) && (
                  <tr key={`${log.MaNhatKy}-diff`}>
                    <td colSpan={6} style={{ padding: '0 16px 12px', background: '#fafafa' }}>
                      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 6, fontWeight: 500 }}>
                        Thay đổi dữ liệu (trái: cũ · phải: mới)
                      </div>
                      <JsonDiff cu={log.GiaTriCu} moi={log.GiaTriMoi} />
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phân trang */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: '1.25rem' }}>
          <button disabled={filters.page <= 1}
            onClick={() => setFilter('page', filters.page - 1)}
            style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #e2e8f0',
              background: '#fff', fontSize: 13, cursor: filters.page <= 1 ? 'not-allowed' : 'pointer',
              color: filters.page <= 1 ? '#cbd5e1' : '#0f172a' }}>
            ← Trước
          </button>
          <span style={{ padding: '6px 14px', fontSize: 13, color: '#475569' }}>
            Trang {filters.page} / {totalPages}
          </span>
          <button disabled={filters.page >= totalPages}
            onClick={() => setFilter('page', filters.page + 1)}
            style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #e2e8f0',
              background: '#fff', fontSize: 13, cursor: filters.page >= totalPages ? 'not-allowed' : 'pointer',
              color: filters.page >= totalPages ? '#cbd5e1' : '#0f172a' }}>
            Tiếp →
          </button>
        </div>
      )}
    </div>
  );
};

export default NhatKyHeThong;