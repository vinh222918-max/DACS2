import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import './Register.css';

const ResetPassword = () => {
  const { token } = useParams(); // Lấy token từ thanh URL
  const navigate = useNavigate();
  
  const [matKhauMoi, setMatKhauMoi] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (matKhauMoi !== confirmPassword) {
      return setError('Mật khẩu xác nhận không khớp!');
    }

    setLoading(true);

    try {
      // Sửa lại URL Backend
      const response = await axios.post(`http://localhost:5001/api/auth/reset-password/${token}`, { matKhauMoi });
      setMessage(response.data.message || 'Đổi mật khẩu thành công!');
      
      // Chuyển về trang đăng nhập sau 2 giây
      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (err) {
      const backendMessage = err.response?.data?.message || err.response?.data;
      setError(backendMessage || 'Có lỗi xảy ra, token có thể đã hết hạn.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reg-wrapper">
      <div className="reg-form-section" style={{ width: '100%', maxWidth: '500px', margin: '0 auto' }}>
        <div className="reg-form-container">
          <div className="reg-brand">
            <div className="reg-brand-icon">
              <span className="material-symbols-outlined">password</span>
            </div>
            <span className="reg-brand-name">Tạo Mật Khẩu Mới</span>
          </div>

          {error && <div className="reg-error-msg">{error}</div>}
          {message && <div className="reg-error-msg" style={{ backgroundColor: '#d4edda', color: '#155724' }}>{message}</div>}

          <form onSubmit={handleSubmit} className="reg-actual-form">
            <div className="reg-input-box">
              <label>Mật khẩu mới</label>
              <div className="reg-input-inner">
                <span className="material-symbols-outlined icon-input">lock</span>
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  value={matKhauMoi} 
                  onChange={(e) => setMatKhauMoi(e.target.value)} 
                  required 
                />
              </div>
            </div>

            <div className="reg-input-box">
              <label>Xác nhận mật khẩu</label>
              <div className="reg-input-inner">
                <span className="material-symbols-outlined icon-input">lock_reset</span>
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  value={confirmPassword} 
                  onChange={(e) => setConfirmPassword(e.target.value)} 
                  required 
                />
              </div>
            </div>

            <button type="submit" className="reg-btn-primary" disabled={loading}>
              {loading ? "ĐANG LƯU..." : "ĐỔI MẬT KHẨU"}
            </button>
          </form>
          
          <p className="reg-footer-link">
            <Link to="/login">Quay lại đăng nhập</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;