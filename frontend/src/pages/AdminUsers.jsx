import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import './AdminUsers.css';

const AdminUsers = () => {
  const [users, setUsers]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [search, setSearch]             = useState('');
  const [searchInput, setSearchInput]   = useState('');
  const [page, setPage]                 = useState(1);
  const [total, setTotal]               = useState(0);
  const [confirmModal, setConfirmModal] = useState(null); // { type, user }
  const LIMIT = 10;

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page, limit: LIMIT });
      if (search) params.append('search', search);
      const res = await api.get(`/admin/users?${params}`);
      if (res.success) {
        setUsers(res.data?.users ?? []);
        setTotal(res.data?.total ?? 0);
      }
    } catch (err) {
      console.error('Lỗi tải người dùng:', err);
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleToggle = async (user) => {
    try {
      setActionLoading(user.MaNguoiDung);
      await api.put(`/admin/users/${user.MaNguoiDung}/toggle`);
      fetchUsers();
    } catch (err) {
      console.error('Lỗi thay đổi trạng thái:', err);
    } finally {
      setActionLoading(null);
      setConfirmModal(null);
    }
  };

  const handleDelete = async (user) => {
    try {
      setActionLoading(user.MaNguoiDung);
      await api.delete(`/admin/users/${user.MaNguoiDung}`);
      fetchUsers();
    } catch (err) {
      console.error('Lỗi xoá người dùng:', err);
    } finally {
      setActionLoading(null);
      setConfirmModal(null);
    }
  };

  const totalPages = Math.ceil(total / LIMIT);

  const roleLabel = (role) => {
    const map = { 1: 'Admin', 2: 'Chủ sân', 3: 'Người dùng' };
    return map[role] ?? `Role ${role}`;
  };

  return (
    <div className="au-wrap">
      {/* Header */}
      <div className="au-header">
        <div>
          <h2 className="au-title">Quản lý người dùng</h2>
          <p className="au-sub">Tổng cộng <strong>{total}</strong> tài khoản</p>
        </div>
        <form className="au-search-form" onSubmit={handleSearch}>
          <div className="au-search-box">
            <span className="material-symbols-outlined au-search-icon">search</span>
            <input
              className="au-search-input"
              placeholder="Tìm theo tên, email, SĐT..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <button className="au-btn-search" type="submit">Tìm</button>
          {search && (
            <button className="au-btn-clear" type="button" onClick={() => { setSearchInput(''); setSearch(''); setPage(1); }}>
              Xoá lọc
            </button>
          )}
        </form>
      </div>

      {/* Table */}
      <div className="au-table-wrap">
        {loading ? (
          <div className="au-loading">
            <div className="au-spinner" />
            <span>Đang tải...</span>
          </div>
        ) : users.length === 0 ? (
          <div className="au-empty">
            <span className="material-symbols-outlined" style={{ fontSize: '3rem', color: '#cbd5e1' }}>person_off</span>
            <p>Không tìm thấy người dùng nào</p>
          </div>
        ) : (
          <table className="au-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Người dùng</th>
                <th>Số điện thoại</th>
                <th>Vai trò</th>
                <th>Số dư ví</th>
                <th>Trạng thái</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, index) => (
                <tr key={u.MaNguoiDung ?? `user-${index}`} className="au-row">
                  <td className="au-cell-id">{(page - 1) * LIMIT + index + 1}</td>
                  <td>
                    <div className="au-user-info">
                      <div className="au-avatar">{(u.HoTen ?? '?')[0].toUpperCase()}</div>
                      <div>
                        <div className="au-name">{u.HoTen}</div>
                        <div className="au-email">{u.Email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="au-phone">{u.SoDienThoai ?? '—'}</td>
                  <td>
                    <span className={`au-role au-role-${u.MaVaiTro}`}>{roleLabel(u.MaVaiTro)}</span>
                  </td>
                  <td className="au-balance">
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(u.SoDuVi ?? 0)}
                  </td>
                  <td>
                    <span className={`au-status ${u.TrangThaiTaiKhoan === 'HoatDong' || u.isActive ? 'au-active' : 'au-locked'}`}>
                      {u.TrangThaiTaiKhoan === 'HoatDong' || u.isActive ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td className="au-actions">
                    <button
                      className={`au-btn-icon ${u.TrangThaiTaiKhoan === 'HoatDong' || u.isActive ? 'au-btn-lock' : 'au-btn-unlock'}`}
                      title={u.TrangThaiTaiKhoan === 'HoatDong' || u.isActive ? 'Khóa tài khoản' : 'Mở khóa'}
                      onClick={() => setConfirmModal({ type: 'toggle', user: u })}
                      disabled={actionLoading === u.MaNguoiDung}
                    >
                      <span className="material-symbols-outlined">
                        {u.TrangThaiTaiKhoan === 'HoatDong' || u.isActive ? 'lock' : 'lock_open'}
                      </span>
                    </button>
                    <button
                      className="au-btn-icon au-btn-delete"
                      title="Xóa người dùng"
                      onClick={() => setConfirmModal({ type: 'delete', user: u })}
                      disabled={actionLoading === u.MaNguoiDung}
                    >
                      <span className="material-symbols-outlined">delete</span>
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
        <div className="au-pagination">
          <button className="au-page-btn" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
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
                ? <span key={`ellipsis-${i}`} className="au-page-ellipsis">…</span>
                : <button key={p} className={`au-page-btn ${p === page ? 'au-page-active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            )}
          <button className="au-page-btn" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
          <span className="au-page-info">Trang {page} / {totalPages}</span>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <div className="au-modal-overlay" onClick={() => setConfirmModal(null)}>
          <div className="au-modal" onClick={e => e.stopPropagation()}>
            <div className={`au-modal-icon ${confirmModal.type === 'delete' ? 'au-modal-danger' : 'au-modal-warn'}`}>
              <span className="material-symbols-outlined">
                {confirmModal.type === 'delete' ? 'delete_forever' : confirmModal.user?.TrangThaiTaiKhoan === 'HoatDong' ? 'lock' : 'lock_open'}
              </span>
            </div>
            <h3 className="au-modal-title">
              {confirmModal.type === 'delete' ? 'Xác nhận xóa' : confirmModal.user?.TrangThaiTaiKhoan === 'HoatDong' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
            </h3>
            <p className="au-modal-body">
              {confirmModal.type === 'delete'
                ? <>Bạn có chắc muốn xóa tài khoản <strong>{confirmModal.user?.HoTen}</strong>? Hành động này không thể hoàn tác.</>
                : <>Bạn có chắc muốn {confirmModal.user?.TrangThaiTaiKhoan === 'HoatDong' ? 'khóa' : 'mở khóa'} tài khoản <strong>{confirmModal.user?.HoTen}</strong>?</>
              }
            </p>
            <div className="au-modal-actions">
              <button className="au-btn-cancel" onClick={() => setConfirmModal(null)}>Hủy</button>
              <button
                className={confirmModal.type === 'delete' ? 'au-btn-danger' : 'au-btn-confirm'}
                onClick={() => confirmModal.type === 'delete' ? handleDelete(confirmModal.user) : handleToggle(confirmModal.user)}
                disabled={actionLoading === confirmModal.user?.MaNguoiDung}
              >
                {actionLoading === confirmModal.user?.MaNguoiDung ? 'Đang xử lý...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;