import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import './AdminDeletedUsers.css';

const AdminDeletedUsers = () => {
  const [users, setUsers]                 = useState([]);
  const [loading, setLoading]             = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [search, setSearch]               = useState('');
  const [searchInput, setSearchInput]     = useState('');
  const [page, setPage]                   = useState(1);
  const [total, setTotal]                 = useState(0);
  const [confirmModal, setConfirmModal]   = useState(null); // { type: 'restore'|'harddelete', user }
  const LIMIT = 10;

  const fetchDeletedUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (search) params.append('search', search);
      const res = await api.get(`/admin/users/deleted?${params}`);
      if (res.success) {
        setUsers(res.data?.users ?? []);
        setTotal(res.data?.total ?? 0);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách đã xóa:', err);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchDeletedUsers(); }, [fetchDeletedUsers]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleRestore = async (user) => {
    try {
      setActionLoading(user.MaNguoiDung);
      await api.put(`/admin/users/${user.MaNguoiDung}/restore`);
      fetchDeletedUsers();
    } catch (err) {
      console.error('Lỗi khôi phục:', err);
    } finally {
      setActionLoading(null);
      setConfirmModal(null);
    }
  };

  const handleHardDelete = async (user) => {
    try {
      setActionLoading(user.MaNguoiDung);
      await api.delete(`/admin/users/${user.MaNguoiDung}/permanent`);
      fetchDeletedUsers();
    } catch (err) {
      console.error('Lỗi xóa vĩnh viễn:', err);
    } finally {
      setActionLoading(null);
      setConfirmModal(null);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const roleLabel = (role) => {
    const map = { 1: 'Admin', 2: 'Chủ sân', 3: 'Người dùng' };
    return map[role] ?? `Role ${role}`;
  };

  return (
    <div className="adu-wrap">
      {/* Header */}
      <div className="adu-header">
        <div className="adu-header-left">
          <div className="adu-icon-wrap">
            <span className="material-symbols-outlined">delete_history</span>
          </div>
          <div>
            <h2 className="adu-title">Tài khoản đã xóa</h2>
            <p className="adu-sub">
              <strong>{total}</strong> tài khoản đang chờ xử lý
            </p>
          </div>
        </div>
        <form className="adu-search-form" onSubmit={handleSearch}>
          <div className="adu-search-box">
            <span className="material-symbols-outlined adu-search-icon">search</span>
            <input
              className="adu-search-input"
              placeholder="Tìm theo tên, email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button className="adu-btn-search" type="submit">Tìm</button>
          {search && (
            <button className="adu-btn-clear" type="button"
              onClick={() => { setSearchInput(''); setSearch(''); setPage(1); }}>
              Xoá lọc
            </button>
          )}
        </form>
      </div>

      {/* Warning Banner */}
      <div className="adu-banner">
        <span className="material-symbols-outlined adu-banner-icon">warning</span>
        <div>
          <strong>Lưu ý:</strong> Tài khoản ở đây đã bị xóa mềm (<code>DaXoa = 1</code>).
          Bạn có thể <span className="adu-text-restore">khôi phục</span> hoặc{' '}
          <span className="adu-text-danger">xóa vĩnh viễn</span> khỏi database.
          Xóa vĩnh viễn <strong>không thể hoàn tác</strong>.
        </div>
      </div>

      {/* Table */}
      <div className="adu-table-wrap">
        {loading ? (
          <div className="adu-loading">
            <div className="adu-spinner" />
            <span>Đang tải...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="adu-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '3rem', color: '#cbd5e1' }}>
              manage_accounts
            </span>
            <p>Không có tài khoản nào đã xóa</p>
          </div>
        ) : (
          <table className="adu-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Người dùng</th>
                <th>Số điện thoại</th>
                <th>Vai trò</th>
                <th>Số dư ví</th>
                <th>Ngày tạo</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, index) => (
                <tr key={u.MaNguoiDung ?? `deleted-${index}`} className="adu-row">
                  <td className="adu-cell-id">{(page - 1) * LIMIT + index + 1}</td>
                  <td>
                    <div className="adu-user-info">
                      <div className="adu-avatar">{(u.HoTen ?? '?')[0].toUpperCase()}</div>
                      <div>
                        <div className="adu-name">{u.HoTen}</div>
                        <div className="adu-email">{u.Email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="adu-phone">{u.SoDienThoai ?? '—'}</td>
                  <td>
                    <span className={`adu-role adu-role-${u.MaVaiTro}`}>{roleLabel(u.MaVaiTro)}</span>
                  </td>
                  <td className="adu-balance">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
                      .format(u.SoDuVi ?? 0)}
                  </td>
                  <td className="adu-date">{formatDate(u.NgayTaoTaiKhoan)}</td>
                  <td className="adu-actions">
                    <button
                      className="adu-btn-icon adu-btn-restore"
                      title="Khôi phục tài khoản"
                      onClick={() => setConfirmModal({ type: 'restore', user: u })}
                      disabled={actionLoading === u.MaNguoiDung}
                    >
                      <span className="material-symbols-outlined">restore</span>
                    </button>
                    <button
                      className="adu-btn-icon adu-btn-hard-delete"
                      title="Xóa vĩnh viễn khỏi DB"
                      onClick={() => setConfirmModal({ type: 'harddelete', user: u })}
                      disabled={actionLoading === u.MaNguoiDung}
                    >
                      <span className="material-symbols-outlined">delete_forever</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="adu-pagination">
          <button className="adu-page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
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
                ? <span key={`ellipsis-${i}`} className="adu-page-ellipsis">…</span>
                : <button key={p} className={`adu-page-btn ${p === page ? 'adu-page-active' : ''}`}
                    onClick={() => setPage(p)}>{p}</button>
            )}
          <button className="adu-page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
          <span className="adu-page-info">Trang {page} / {totalPages}</span>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <div className="adu-modal-overlay" onClick={() => setConfirmModal(null)}>
          <div className="adu-modal" onClick={e => e.stopPropagation()}>
            <div className={`adu-modal-icon ${confirmModal.type === 'harddelete' ? 'adu-icon-danger' : 'adu-icon-restore'}`}>
              <span className="material-symbols-outlined">
                {confirmModal.type === 'harddelete' ? 'delete_forever' : 'restore'}
              </span>
            </div>

            <h3 className="adu-modal-title">
              {confirmModal.type === 'harddelete' ? 'Xóa vĩnh viễn?' : 'Khôi phục tài khoản?'}
            </h3>

            <p className="adu-modal-body">
              {confirmModal.type === 'harddelete' ? (
                <>
                  Bạn sắp xóa vĩnh viễn tài khoản{' '}
                  <strong>{confirmModal.user?.HoTen}</strong> ({confirmModal.user?.Email}){' '}
                  khỏi database.<br />
                  <span className="adu-text-danger">
                    ⚠ Hành động này không thể hoàn tác và có thể gây lỗi dữ liệu liên quan.
                  </span>
                </>
              ) : (
                <>
                  Khôi phục tài khoản <strong>{confirmModal.user?.HoTen}</strong> ({confirmModal.user?.Email})?
                  <br />Tài khoản sẽ hoạt động trở lại bình thường.
                </>
              )}
            </p>

            <div className="adu-modal-actions">
              <button className="adu-btn-cancel" onClick={() => setConfirmModal(null)}>Hủy</button>
              <button
                className={confirmModal.type === 'harddelete' ? 'adu-btn-danger' : 'adu-btn-confirm-restore'}
                onClick={() => confirmModal.type === 'harddelete'
                  ? handleHardDelete(confirmModal.user)
                  : handleRestore(confirmModal.user)
                }
                disabled={actionLoading === confirmModal.user?.MaNguoiDung}
              >
                {actionLoading === confirmModal.user?.MaNguoiDung
                  ? 'Đang xử lý...'
                  : confirmModal.type === 'harddelete' ? 'Xóa vĩnh viễn' : 'Khôi phục'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDeletedUsers;