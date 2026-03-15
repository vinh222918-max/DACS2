import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios'; // Nhớ import axios hoặc instance api của bạn
import './Register.css'; // Dùng lại CSS cũ cho đồng bộ

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      // Sửa lại URL cho đúng với cấu hình Backend của bạn (VD: http://localhost:5000/api/auth/forgot-password)
      const response = await axios.post('http://localhost:5001/api/auth/forgot-password', { email });
      setMessage(response.data.message || 'Đã gửi link đặt lại mật khẩu vào email của bạn!');
    } catch (err) {
      const backendMessage = err.response?.data?.message || err.response?.data;
      setError(backendMessage || 'Có lỗi xảy ra, vui lòng thử lại.');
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
              <span className="material-symbols-outlined">lock_reset</span>
            </div>
            <span className="reg-brand-name">Quên Mật Khẩu</span>
          </div>

          <div className="reg-intro">
            <p className="reg-intro-p">Nhập email bạn đã đăng ký, chúng tôi sẽ gửi link đặt lại mật khẩu cho bạn.</p>
          </div>

          {error && <div className="reg-error-msg">{error}</div>}
          {message && <div className="reg-error-msg" style={{ backgroundColor: '#d4edda', color: '#155724', border: '1px solid #c3e6cb' }}>{message}</div>}

          <form onSubmit={handleSubmit} className="reg-actual-form">
            <div className="reg-input-box">
              <label>Email của bạn</label>
              <div className="reg-input-inner">
                <span className="material-symbols-outlined icon-input">mail</span>
                <input 
                  type="email" 
                  placeholder="example@gmail.com" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                />
              </div>
            </div>

            <button type="submit" className="reg-btn-primary" disabled={loading}>
              {loading ? "ĐANG GỬI..." : "GỬI LINK ĐẶT LẠI MẬT KHẨU"}
            </button>
          </form>

          <p className="reg-footer-link">
            Nhớ lại mật khẩu? <Link to="/login">Đăng nhập</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;