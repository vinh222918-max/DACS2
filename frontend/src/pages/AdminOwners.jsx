import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import './AdminOwners.css';

const AdminOwners = () => {
  const [facilities, setFacilities]     = useState([]);
  const [loading, setLoading]           = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [page, setPage]                 = useState(1);
  const [total, setTotal]               = useState(0);
  const [detailModal, setDetailModal]   = useState(null);
  const [toggleModal, setToggleModal]   = useState(null);
  const LIMIT = 10;

  const fetchFacilities = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/facilities?page=${page}&limit=${LIMIT}`);
      if (res.success) {
        setFacilities(res.data?.facilities ?? []);
        setTotal(res.data?.total ?? 0);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách sân:', err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchFacilities(); }, [fetchFacilities]);

  const handleToggle = async (facility) => {
    const newStatus = facility.TrangThaiHoatDong === 'DangHoatDong' ? 'TamDong' : 'DangHoatDong';
    try {
      setActionLoading(facility.MaCumSan);
      await api.patch(`/admin/facilities/${facility.MaCumSan}/status`, { trangThai: newStatus });
      fetchFacilities();
    } catch (err) {
      console.error('Lỗi thay đổi trạng thái sân:', err);
    } finally {
      setActionLoading(null);
      setToggleModal(null);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  const statusInfo = (status) => {
    if (status === 'DangHoatDong') return { label: 'Đang hoạt động', cls: 'ao-active' };
    if (status === 'TamDong')      return { label: 'Tạm đóng',       cls: 'ao-paused' };
    return { label: status ?? '—', cls: 'ao-unknown' };
  };

  return (
    <div className="ao-wrap">
      {/* Header */}
      <div className="ao-header">
        <div>
          <h2 className="ao-title">Quản lý chủ sân</h2>
          <p className="ao-sub">Tổng cộng <strong>{total}</strong> cơ sở</p>
        </div>
      </div>

      {/* Table */}
      <div className="ao-table-wrap">
        {loading ? (
          <div className="ao-loading">
            <div className="ao-spinner" />
            <span>Đang tải...</span>
          </div>
        ) : facilities.length === 0 ? (
          <div className="ao-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '3rem', color: '#cbd5e1' }}>stadium</span>
            <p>Không có cơ sở nào</p>
          </div>
        ) : (
          <table className="ao-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Cơ sở</th>
                <th>Chủ sân</th>
                <th>Tỉnh/Thành</th>
                <th>Số sân</th>
                <th>Đánh giá</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {facilities.map((f, index) => {
                const { label, cls } = statusInfo(f.TrangThaiHoatDong);
                return (
                  <tr key={f.MaCumSan ?? `facility-${index}`} className="ao-row">
                    <td className="ao-cell-id">{(page - 1) * LIMIT + index + 1}</td>
                    <td>
                      <div className="ao-name">{f.TenCumSan}</div>
                      <div className="ao-addr">{f.DiaChi}</div>
                    </td>
                    <td>
                      <div className="ao-owner-info">
                        <div className="ao-avatar">{(f.TenChuSan ?? '?')[0].toUpperCase()}</div>
                        <span>{f.TenChuSan ?? '—'}</span>
                      </div>
                    </td>
                    <td className="ao-city">{f.TinhThanh ?? '—'}</td>
                    <td className="ao-count">
                      <span className="ao-badge-count">{f.TongSan ?? 0} sân</span>
                    </td>
                    <td>
                      <div className="ao-rating">
                        <span className="material-symbols-outlined ao-star">star</span>
                        {f.DiemDanhGiaTrungBinh != null
                          ? Number(f.DiemDanhGiaTrungBinh).toFixed(1)
                          : '—'}
                        <span className="ao-rating-count">({f.TongSoDanhGia ?? 0})</span>
                      </div>
                    </td>
                    <td><span className={`ao-status ${cls}`}>{label}</span></td>
                    <td className="ao-actions">
                      <button
                        className="ao-btn-icon ao-btn-detail"
                        title="Xem chi tiết"
                        onClick={() => setDetailModal(f)}
                      >
                        <span className="material-symbols-outlined">visibility</span>
                      </button>
                      <button
                        className={`ao-btn-icon ${f.TrangThaiHoatDong === 'DangHoatDong' ? 'ao-btn-pause' : 'ao-btn-play'}`}
                        title={f.TrangThaiHoatDong === 'DangHoatDong' ? 'Tạm đóng' : 'Mở hoạt động'}
                        onClick={() => setToggleModal(f)}
                        disabled={actionLoading === f.MaCumSan}
                      >
                        <span className="material-symbols-outlined">
                          {f.TrangThaiHoatDong === 'DangHoatDong' ? 'pause_circle' : 'play_circle'}
                        </span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="ao-pagination">
          <button className="ao-page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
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
                ? <span key={`ellipsis-${i}`} className="ao-page-ellipsis">…</span>
                : <button key={p} className={`ao-page-btn ${p === page ? 'ao-page-active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            )}
          <button className="ao-page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
          <span className="ao-page-info">Trang {page} / {totalPages}</span>
        </div>
      )}

      {/* Detail Modal */}
      {detailModal && (
        <div className="ao-modal-overlay" onClick={() => setDetailModal(null)}>
          <div className="ao-modal ao-modal-large" onClick={e => e.stopPropagation()}>
            <div className="ao-modal-head">
              <h3 className="ao-modal-title">Chi tiết cơ sở</h3>
              <button className="ao-modal-close" onClick={() => setDetailModal(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="ao-detail-grid">
              <DetailRow icon="stadium"       label="Tên cơ sở"   value={detailModal.TenCumSan} />
              <DetailRow icon="location_on"   label="Địa chỉ"     value={detailModal.DiaChi} />
              <DetailRow icon="map"           label="Tỉnh/Thành"  value={detailModal.TinhThanh} />
              <DetailRow icon="person"        label="Chủ sân"     value={detailModal.TenChuSan} />
              <DetailRow icon="sports_soccer" label="Tổng số sân" value={`${detailModal.TongSan ?? 0} sân`} />
              <DetailRow
                icon="star"
                label="Đánh giá"
                value={detailModal.DiemDanhGiaTrungBinh != null
                  ? `${Number(detailModal.DiemDanhGiaTrungBinh).toFixed(1)} ⭐ (${detailModal.TongSoDanhGia ?? 0} lượt)`
                  : 'Chưa có đánh giá'}
              />
              <DetailRow icon="info" label="Trạng thái" value={statusInfo(detailModal.TrangThaiHoatDong).label} />
            </div>
            <div className="ao-modal-footer">
              <button className="ao-btn-close-modal" onClick={() => setDetailModal(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* Toggle Confirm Modal */}
      {toggleModal && (
        <div className="ao-modal-overlay" onClick={() => setToggleModal(null)}>
          <div className="ao-modal" onClick={e => e.stopPropagation()}>
            <div className={`ao-modal-icon-wrap ${toggleModal.TrangThaiHoatDong === 'DangHoatDong' ? 'ao-icon-warn' : 'ao-icon-success'}`}>
              <span className="material-symbols-outlined">
                {toggleModal.TrangThaiHoatDong === 'DangHoatDong' ? 'pause_circle' : 'play_circle'}
              </span>
            </div>
            <h3 className="ao-modal-title" style={{ textAlign: 'center', marginTop: '1rem' }}>
              {toggleModal.TrangThaiHoatDong === 'DangHoatDong' ? 'Tạm đóng cơ sở?' : 'Mở hoạt động?'}
            </h3>
            <p className="ao-modal-body">
              Bạn có chắc muốn <strong>{toggleModal.TrangThaiHoatDong === 'DangHoatDong' ? 'tạm đóng' : 'mở lại hoạt động'}</strong> cơ sở <strong>{toggleModal.TenCumSan}</strong>?
            </p>
            <div className="ao-modal-actions">
              <button className="ao-btn-cancel" onClick={() => setToggleModal(null)}>Hủy</button>
              <button
                className={toggleModal.TrangThaiHoatDong === 'DangHoatDong' ? 'ao-btn-pause-confirm' : 'ao-btn-play-confirm'}
                onClick={() => handleToggle(toggleModal)}
                disabled={actionLoading === toggleModal.MaCumSan}
              >
                {actionLoading === toggleModal.MaCumSan ? 'Đang xử lý...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DetailRow = ({ icon, label, value }) => (
  <div className="ao-detail-row">
    <span className="material-symbols-outlined ao-detail-icon">{icon}</span>
    <div>
      <div className="ao-detail-label">{label}</div>
      <div className="ao-detail-value">{value ?? '—'}</div>
    </div>
  </div>
);

export default AdminOwners;