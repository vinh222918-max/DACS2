import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Link, useLocation, Routes, Route } from 'react-router-dom'; 
import './AdminDashboard.css';
import AdminDeletedUsers from './AdminDeletedUsers';

// TÍCH HỢP CÁC COMPONENT VỪA TẠO
import AdminUsers from './AdminUsers';
import AdminOwners from './AdminOwners';
import AdminLogs from './AdminLogs';

const AdminDashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalOwners: 0,
    totalRevenue: 0,
    pendingOwners: [],
    recentUsers: [],
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users?page=1&limit=10'),
      ]);

      if (statsRes.success) {
        const d = statsRes.data;
        setStats({
          totalUsers:    d.TongNguoiDung   ?? 0,
          totalOwners:   d.TongSan         ?? 0,
          totalRevenue:  d.DoanhThuTong    ?? 0,
          pendingOwners: [],
          recentUsers:   usersRes.success ? (usersRes.data?.users ?? []) : [],
        });
      }
    } catch (error) {
      console.error('Lỗi fetch stats:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleApprove = async (maChuSan) => {
    try {
      setActionLoading(maChuSan);
      await api.put(`/admin/owners/${maChuSan}/approve`);
      fetchStats();
    } catch (error) {
      console.error('Lỗi duyệt chủ sân:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleUser = async (maNguoiDung, isActive) => {
    try {
      setActionLoading(maNguoiDung);
      await api.put(`/admin/users/${maNguoiDung}/toggle`);
      fetchStats();
    } catch (error) {
      console.error('Lỗi thay đổi trạng thái:', error);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <LoadingSpinner />;

  const navLinks = [
    { to: '/admin',          icon: 'dashboard',       label: 'Tổng quan' },
    { to: '/admin/users',    icon: 'person',          label: 'Người dùng' },
    { to: '/admin/owners',   icon: 'stadium',         label: 'Chủ sân' },
    { to: '/admin/bookings', icon: 'calendar_month',  label: 'Đặt sân' },
    { to: '/admin/nhat-ky',  icon: 'history',         label: 'Nhật ký' },
    { to: '/admin/deleted-users', icon: 'delete_history', label: 'Thùng rác' }
  ];

  return (
    <div className="admin-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div style={{ padding: '1.25rem 1rem 1rem', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="material-symbols-outlined" style={{ color: '#2563eb', fontSize: '1.5rem' }}>
              sports_soccer
            </span>
            <span style={{ fontWeight: 700, fontSize: '1.125rem', color: '#0f172a' }}>
              Sân Bóng Pro
            </span>
          </div>
        </div>

        <nav style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {navLinks.map(({ to, icon, label }) => {
            const isActive = to === '/admin'
              ? location.pathname === '/admin' || location.pathname === '/admin/'
              : location.pathname.startsWith(to);
            return (
              <Link key={to} to={to} className={`nav-item${isActive ? ' nav-item-active' : ''}`}>
                <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        {/* Header */}
        <header className="admin-header">
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#0f172a' }}>Bảng điều khiển</h2>
            <p style={{ color: '#64748b', fontSize: '0.875rem', marginTop: '2px' }}>
              Chào mừng, {user?.hoTen}
            </p>
          </div>
        </header>

        {/* NẾU LÀ TRANG CHỦ ADMIN (/admin) THÌ HIỆN THỐNG KÊ */}
        {location.pathname === '/admin' || location.pathname === '/admin/' ? (
          <>
            {/* Statistics Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.25rem', marginBottom: '2rem' }}>
              <StatCard icon="group"    label="Người dùng" value={stats.totalUsers}  color="#2563eb" bgColor="#eff6ff" />
              <StatCard icon="stadium"  label="Chủ sân"    value={stats.totalOwners} color="#16a34a" bgColor="#f0fdf4" />
              <StatCard
                icon="payments"
                label="Doanh thu"
                value={new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(stats.totalRevenue)}
                color="#d97706"
                bgColor="#fffbeb"
              />
            </div>

            {/* Pending Approvals Table */}
            <div className="table-wrapper" style={{ marginBottom: '1.5rem' }}>
              <div style={{ padding: '1rem', borderBottom: '1px solid #e2e8f0', fontWeight: 600, fontSize: '0.9375rem', color: '#0f172a' }}>
                Yêu cầu đăng ký ({stats.pendingOwners?.length ?? 0})
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Cơ sở</th>
                    <th>Địa chỉ</th>
                    <th style={{ textAlign: 'right' }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.pendingOwners?.length === 0 ? (
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                        Không có yêu cầu nào
                      </td>
                    </tr>
                  ) : (
                    stats.pendingOwners.map((owner, index) => (
  <tr key={owner.maChuSan ?? `owner-${index}`}>
                        <td style={{ fontWeight: 500 }}>{owner.tenCoSo}</td>
                        <td style={{ color: '#64748b' }}>{owner.diaChi}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn-approve"
                            onClick={() => handleApprove(owner.maChuSan)}
                            disabled={actionLoading === owner.maChuSan}
                          >
                            {actionLoading === owner.maChuSan ? 'Đang xử lý...' : 'Duyệt'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Recent Users Table */}
            <div className="table-wrapper">
              <div style={{ padding: '1rem', borderBottom: '1px solid #e2e8f0', fontWeight: 600, fontSize: '0.9375rem', color: '#0f172a' }}>
                Người dùng mới
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Người dùng</th>
                    <th>Trạng thái</th>
                    <th style={{ textAlign: 'right' }}>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentUsers?.length === 0 ? (
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                        Chưa có người dùng
                      </td>
                    </tr>
                  ) : (
                    stats.recentUsers.map((u, index) => (
  <tr key={u.maNguoiDung ?? `user-${index}`}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{u.hoTen}</div>
                          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{u.email}</div>
                        </td>
                        <td>
                          <span style={{
                            padding: '3px 10px', borderRadius: '9999px',
                            fontSize: '0.75rem', fontWeight: 500,
                            backgroundColor: u.isActive ? '#f0fdf4' : '#fef2f2',
                            color: u.isActive ? '#166534' : '#991b1b',
                          }}>
                            {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            className="btn-toggle"
                            style={{ color: u.isActive ? '#dc2626' : '#2563eb' }}
                            onClick={() => handleToggleUser(u.maNguoiDung, u.isActive)}
                            disabled={actionLoading === u.maNguoiDung}
                          >
                            {actionLoading === u.maNguoiDung
                              ? 'Đang xử lý...'
                              : u.isActive ? 'Khóa' : 'Mở khóa'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          /* ĐÃ THAY THẾ PLACEHOLDER BẰNG COMPONENT THẬT */
          <div style={{ padding: '2rem', backgroundColor: '#fff', borderRadius: '12px', marginTop: '1rem', boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1)' }}>
            <Routes>
               <Route path="users" element={<AdminUsers />} />
               <Route path="owners" element={<AdminOwners />} />
               <Route path="bookings" element={<h2 style={{ color: '#d97706' }}>Giao diện Quản lý Đặt sân (Đang làm)</h2>} />
               <Route path="nhat-ky" element={<AdminLogs />} />
               <Route path="deleted-users" element={<AdminDeletedUsers />} />
            </Routes>
          </div>
        )}
      </main>
    </div>
  );
};

/* ===== Sub-components ===== */
const StatCard = ({ icon, label, value, color, bgColor }) => (
  <div className="stat-card">
    <div style={{
      width: '2.5rem', height: '2.5rem', borderRadius: '0.5rem',
      backgroundColor: bgColor, display: 'flex', alignItems: 'center',
      justifyContent: 'center', marginBottom: '1rem', color,
    }}>
      <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>{icon}</span>
    </div>
    <p style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: 500 }}>{label}</p>
    <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: '4px', color: '#0f172a' }}>{value}</h3>
  </div>
);

const LoadingSpinner = () => (
  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center',
    alignItems: 'center', minHeight: '100vh', gap: '1rem' }}>
    <div style={{ width: '3rem', height: '3rem', borderRadius: '50%',
      border: '3px solid #e2e8f0', borderTopColor: '#2563eb',
      animation: 'spin 0.8s linear infinite' }} />
    <p style={{ color: '#64748b', fontWeight: 500 }}>Đang tải dữ liệu...</p>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

export default AdminDashboard;