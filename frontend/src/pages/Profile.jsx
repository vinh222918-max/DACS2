import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/api';
import './Profile.css';

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // State cho chỉnh sửa thông tin
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ HoTen: '', SoDienThoai: '' });
  const [isUpdating, setIsUpdating] = useState(false);

  // State cho đổi mật khẩu
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [pwdData, setPwdData] = useState({ matKhauCu: '', matKhauMoi: '', xacNhanMatKhau: '' });
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });

  const fetchProfile = useCallback(async () => {
    try {
      const response = await authService.getProfile();
      
      // Với interceptor mới, response đã là data rồi
      const userData = response.data || response; 
      
      setProfile(userData);
      setEditData({ HoTen: userData.hoTen, SoDienThoai: userData.soDienThoai || '' });;
    } catch (error) {
      console.error('Lỗi lấy hồ sơ:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchProfile();
  }, [user, navigate, fetchProfile]);

  const handleLogout = () => {
    if (window.confirm('Bạn có chắc muốn đăng xuất?')) {
      logout();
      navigate('/login');
    }
  };

  const handleUpdateProfile = async () => {
    if (!editData.hoTen.trim()) return alert('Họ tên không được để trống');
    setIsUpdating(true);

    try {
      await authService.updateProfile(editData);
      setProfile(prev => ({ ...prev, hoTen: editData.HoTen, soDienThoai: editData.SoDienThoai }));
      setIsEditing(false);
      alert('Cập nhật thành công!');
    } catch (error) {
      alert('Lỗi cập nhật: ' + (error.response?.data?.message || 'Server error'));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdData.matKhauMoi !== pwdData.xacNhanMatKhau) {
      return setPwdMsg({ type: 'error', text: 'Mật khẩu mới không khớp!' });
    }
    try {
      await authService.changePassword({
        matKhauCu: pwdData.matKhauCu,
        matKhauMoi: pwdData.matKhauMoi
      });
      setPwdMsg({ type: 'success', text: 'Đổi mật khẩu thành công!' });
      setTimeout(() => {
        setShowPasswordModal(false);
        setPwdData({ matKhauCu: '', matKhauMoi: '', xacNhanMatKhau: '' });
        setPwdMsg({ type: '', text: '' });
      }, 2000);
    } catch (error) {
      setPwdMsg({ type: 'error', text: error.response?.data?.message || 'Lỗi đổi mật khẩu' });
    }
  };

  if (loading) return <div className="loading-state">Đang tải hồ sơ...</div>;
  if (!profile) return <div className="error-state">Không tìm thấy thông tin người dùng!</div>;

  return (
    <div className="profile-page-container">
      <div className="profile-main-card">
        
        {/* PHẦN ĐẦU TRANG */}
        <header className="profile-header">
          <div className="profile-identity">
            <div className="avatar-box">
              {profile.hoTen ? profile.hoTen.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="identity-text">
              <h1 className="display-name">{profile.hoTen}</h1>
              <p className="display-email">{profile.email}</p>
              <button className="link-action-btn" onClick={() => setShowPasswordModal(true)}>
                <span className="material-symbols-outlined">lock_reset</span> Đổi mật khẩu
              </button>
            </div>
          </div>
          <button className="logout-btn" onClick={handleLogout}>
            <span className="material-symbols-outlined">logout</span> Thoát
          </button>
        </header>

        <div className="profile-grid">
          {/* CỘT TRÁI: THÔNG TIN CHI TIẾT */}
          <section className="profile-section">
            <div className="section-title-area">
              <h2 className="section-title">Chi tiết tài khoản</h2>
              {!isEditing ? (
                <button className="edit-trigger" onClick={() => setIsEditing(true)}>
                  <span className="material-symbols-outlined">edit_square</span>
                </button>
              ) : (
                <div className="edit-controls">
                  <button className="cancel-btn" onClick={() => setIsEditing(false)}>Hủy</button>
                  <button className="save-btn" onClick={handleUpdateProfile} disabled={isUpdating}>
                    {isUpdating ? '...' : 'Lưu'}
                  </button>
                </div>
              )}
            </div>

            <div className="info-fields">
              {isEditing ? (
                <div className="edit-form">
                  <div className="field-group">
                    <label>Họ và Tên</label>
                    <input 
                      type="text" 
                      value={editData.HoTen} 
                      onChange={e => setEditData({...editData, HoTen: e.target.value})} 
                    />
                  </div>
                  <div className="field-group">
                    <label>Số điện thoại</label>
                    <input 
                      type="text" 
                      value={editData.SoDienThoai} 
                      onChange={e => setEditData({...editData, SoDienThoai: e.target.value})} 
                    />
                  </div>
                </div>
              ) : (
                <div className="view-list">
                  <InfoItem icon="person"  label="Tên hiển thị"  value={profile.hoTen} />
<InfoItem icon="call"    label="Số điện thoại" value={profile.soDienThoai || 'Chưa cập nhật'} />
<InfoItem icon="mail"    label="Email"          value={profile.email} />
<InfoItem icon="event"   label="Ngày tham gia"  value={profile.ngayTaoTaiKhoan ? new Date(profile.ngayTaoTaiKhoan).toLocaleDateString('vi-VN') : 'Chưa có'} />
                  
                </div>
              )}
            </div>
          </section>

          {/* CỘT PHẢI: VÍ & TÀI CHÍNH */}
          <section className="profile-section">
            <h2 className="section-title">Ví của tôi</h2>
            <div className="wallet-card-ui">
              <span className="wallet-chip-icon"></span>
              <p className="wallet-subtitle">Số dư hiện tại</p>
              <h3 className="wallet-amount">
                {Number(profile.SoDuVi || 0).toLocaleString()} <span className="currency-unit">VNĐ</span>
              </h3>
            </div>
            <div className="wallet-quick-actions">
              <button className="action-card-btn">
                <span className="material-symbols-outlined">payments</span>
                <span>Nạp tiền</span>
              </button>
              <button className="action-card-btn secondary">
                <span className="material-symbols-outlined">history_edu</span>
                <span>Giao dịch</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* MODAL ĐỔI MẬT KHẨU */}
      {showPasswordModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <div className="modal-head">
              <h3>Đổi mật khẩu mới</h3>
              <button className="close-modal" onClick={() => setShowPasswordModal(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            {pwdMsg.text && (
              <div className={`form-alert ${pwdMsg.type}`}>{pwdMsg.text}</div>
            )}

            <form className="modal-body" onSubmit={handleChangePassword}>
              <div className="modal-input-group">
                <label>Mật khẩu cũ</label>
                <input type="password" required value={pwdData.matKhauCu} onChange={e => setPwdData({...pwdData, matKhauCu: e.target.value})} />
              </div>
              <div className="modal-input-group">
                <label>Mật khẩu mới</label>
                <input type="password" required value={pwdData.matKhauMoi} onChange={e => setPwdData({...pwdData, matKhauMoi: e.target.value})} />
              </div>
              <div className="modal-input-group">
                <label>Xác nhận lại</label>
                <input type="password" required value={pwdData.xacNhanMatKhau} onChange={e => setPwdData({...pwdData, xacNhanMatKhau: e.target.value})} />
              </div>
              <button type="submit" className="submit-pwd-btn">Cập nhật mật khẩu</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Component con hiển thị từng dòng thông tin
const InfoItem = ({ icon, label, value }) => (
  <div className="info-item-row">
    <div className="info-icon">
      <span className="material-symbols-outlined">{icon}</span>
    </div>
    <div className="info-text">
      <span className="info-label">{label}</span>
      <span className="info-value">{value}</span>
    </div>
  </div>
);

export default Profile;