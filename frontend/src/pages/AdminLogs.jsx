import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import './AdminLogs.css';

const AdminLogs = () => {
  const [logs, setLogs]         = useState([]);
  const [loading, setLoading]   = useState(true);
  const [page, setPage]         = useState(1);
  const [total, setTotal]       = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [hanhDongList, setHanhDongList] = useState([]);
  const [detailLog, setDetailLog] = useState(null);

  const [filters, setFilters] = useState({ hanhDong: '', tuNgay: '', denNgay: '' });
  const [applied, setApplied] = useState({ hanhDong: '', tuNgay: '', denNgay: '' });

  const LIMIT = 20;

  // Load danh sách hành động cho dropdown
  useEffect(() => {
    api.get('/admin/logs/hanh-dong')
      .then(res => { if (res.success) setHanhDongList(res.data ?? []); })
      .catch(() => {});
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (applied.hanhDong) params.append('hanhDong', applied.hanhDong);
      if (applied.tuNgay)   params.append('tuNgay',   applied.tuNgay);
      if (applied.denNgay)  params.append('denNgay',  applied.denNgay);

      const res = await api.get(`/admin/logs?${params}`);
      if (res.success) {
        setLogs(res.data?.logs ?? []);
        setTotal(res.data?.total ?? 0);
        setTotalPages(res.data?.totalPages ?? 1);
      }
    } catch (err) {
      console.error('Lỗi tải nhật ký:', err);
    } finally {
      setLoading(false);
    }
  }, [page, applied]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const handleApplyFilter = () => { setPage(1); setApplied({ ...filters }); };
  const handleResetFilter = () => {
    const empty = { hanhDong: '', tuNgay: '', denNgay: '' };
    setFilters(empty); setApplied(empty); setPage(1);
  };

  const formatTime = (t) => {
    if (!t) return '—';
    const d = new Date(t);
    return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const actionColor = (action) => {
    if (!action) return 'al-tag-default';
    const a = action.toUpperCase();
    if (a.includes('XOA') || a.includes('DELETE')) return 'al-tag-danger';
    if (a.includes('TAM_DONG') || a.includes('KHOA')) return 'al-tag-warn';
    if (a.includes('MO') || a.includes('DUYET') || a.includes('CREATE')) return 'al-tag-success';
    if (a.includes('UPDATE') || a.includes('CAP_NHAT')) return 'al-tag-info';
    return 'al-tag-default';
  };

  return (
    <div className="al-wrap">
      {/* Header */}
      <div className="al-header">
        <div>
          <h2 className="al-title">Nhật ký hệ thống</h2>
          <p className="al-sub">Tổng cộng <strong>{total}</strong> bản ghi</p>
        </div>
      </div>

      {/* Filters */}
      <div className="al-filter-bar">
        <div className="al-filter-group">
          <label className="al-filter-label">Hành động</label>
          <select
            className="al-select"
            value={filters.hanhDong}
            onChange={e => setFilters(f => ({ ...f, hanhDong: e.target.value }))}
          >
            <option value="">Tất cả</option>
            {hanhDongList.map(h => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>
        <div className="al-filter-group">
          <label className="al-filter-label">Từ ngày</label>
          <input
            type="date" className="al-input-date"
            value={filters.tuNgay}
            onChange={e => setFilters(f => ({ ...f, tuNgay: e.target.value }))}
          />
        </div>
        <div className="al-filter-group">
          <label className="al-filter-label">Đến ngày</label>
          <input
            type="date" className="al-input-date"
            value={filters.denNgay}
            onChange={e => setFilters(f => ({ ...f, denNgay: e.target.value }))}
          />
        </div>
        <div className="al-filter-actions">
          <button className="al-btn-apply" onClick={handleApplyFilter}>Lọc</button>
          <button className="al-btn-reset" onClick={handleResetFilter}>Đặt lại</button>
        </div>
      </div>

      {/* Table */}
      <div className="al-table-wrap">
        {loading ? (
          <div className="al-loading">
            <div className="al-spinner" />
            <span>Đang tải...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="al-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '3rem', color: '#cbd5e1' }}>history</span>
            <p>Không có nhật ký nào</p>
          </div>
        ) : (
          <table className="al-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Thời gian</th>
                <th>Người thực hiện</th>
                <th>Hành động</th>
                <th>Bảng bị ảnh hưởng</th>
                <th>Mã dữ liệu</th>
                <th style={{ textAlign: 'right' }}>Chi tiết</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log, index) => (
                <tr key={log.MaNhatKy ?? `log-${index}`} className="al-row">
                  <td className="al-cell-id">{(page - 1) * LIMIT + index + 1}</td>
                  <td className="al-time">{formatTime(log.ThoiGian)}</td>
                  <td>
                    <div className="al-user">
                      <div className="al-user-name">{log.TenNguoiDung ?? 'Hệ thống'}</div>
                      {log.Email && <div className="al-user-email">{log.Email}</div>}
                    </div>
                  </td>
                  <td>
                    <span className={`al-tag ${actionColor(log.HanhDong)}`}>{log.HanhDong ?? '—'}</span>
                  </td>
                  <td className="al-table-name">{log.BangBiAnhHuong ?? '—'}</td>
                  <td className="al-data-id">{log.MaDuLieuBiAnh ?? '—'}</td>
                  <td style={{ textAlign: 'right' }}>
                    {(log.GiaTriCu || log.GiaTriMoi) && (
                      <button className="al-btn-detail" onClick={() => setDetailLog(log)}>
                        <span className="material-symbols-outlined">open_in_new</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="al-pagination">
          <button className="al-page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
            .reduce((acc, p, i, arr) => {
              if (i > 0 && p - arr[i - 1] > 1) acc.push('...');
              acc.push(p);
              return acc;
            }, [])
            .map((p, i) =>
              p === '...'
                ? <span key={`ellipsis-${i}`} className="al-page-ellipsis">…</span>
                : <button key={p} className={`al-page-btn ${p === page ? 'al-page-active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            )}
          <button className="al-page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
          <span className="al-page-info">Trang {page} / {totalPages}</span>
        </div>
      )}

      {/* Detail Modal */}
      {detailLog && (
        <div className="al-modal-overlay" onClick={() => setDetailLog(null)}>
          <div className="al-modal" onClick={e => e.stopPropagation()}>
            <div className="al-modal-head">
              <h3 className="al-modal-title">Chi tiết thay đổi</h3>
              <button className="al-modal-close" onClick={() => setDetailLog(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="al-modal-meta">
              <span className={`al-tag ${actionColor(detailLog.HanhDong)}`}>{detailLog.HanhDong}</span>
              <span className="al-meta-time">{formatTime(detailLog.ThoiGian)}</span>
            </div>
            <div className="al-diff-grid">
              <div className="al-diff-col">
                <div className="al-diff-label">Giá trị cũ</div>
                <pre className="al-diff-pre al-diff-old">
                  {detailLog.GiaTriCu
                    ? JSON.stringify(
                        typeof detailLog.GiaTriCu === 'string'
                          ? JSON.parse(detailLog.GiaTriCu)
                          : detailLog.GiaTriCu,
                        null, 2
                      )
                    : 'Không có'}
                </pre>
              </div>
              <div className="al-diff-col">
                <div className="al-diff-label">Giá trị mới</div>
                <pre className="al-diff-pre al-diff-new">
                  {detailLog.GiaTriMoi
                    ? JSON.stringify(
                        typeof detailLog.GiaTriMoi === 'string'
                          ? JSON.parse(detailLog.GiaTriMoi)
                          : detailLog.GiaTriMoi,
                        null, 2
                      )
                    : 'Không có'}
                </pre>
              </div>
            </div>
            <div className="al-modal-footer">
              <button className="al-btn-close" onClick={() => setDetailLog(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLogs;