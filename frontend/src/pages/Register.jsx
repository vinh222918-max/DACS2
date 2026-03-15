import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './Register.css';

const Register = () => {
  const [formData, setFormData] = useState({
    hoTen: '',
    tenDangNhap: '',
    email: '',
    soDienThoai: '',
    matKhau: '',
    confirmPassword: ''
  });
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (formData.matKhau !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp!');
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword, ...dataToSend } = formData;
      await register(dataToSend);
      navigate('/');
    } catch (err) {
      // Fix: interceptor unwrap, so err.message hoặc err.response.data.message
      setError(err.message || err.response?.data?.message || 'Đăng ký thất bại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reg-wrapper">
      {/* CỘT TRÁI - ẢNH NỀN & NỘI DUNG */}
      <div className="reg-banner">
        <div className="reg-banner-overlay"></div>
        <img 
          src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=2093&auto=format&fit=crop" 
          alt="Stadium" 
          className="reg-banner-img"
        />
        <div className="reg-banner-text">
          <h1 className="reg-banner-h1">Kết nối đam mê thể thao</h1>
          <p className="reg-banner-p">Đặt sân nhanh chóng, thi đấu dễ dàng cùng hàng ngàn vận động viên khác.</p>
        </div>
      </div>

      {/* CỘT PHẢI - FORM ĐĂNG KÝ */}
      <div className="reg-form-section">
        <div className="reg-form-container">
          {/* Logo */}
          <div className="reg-brand">
            <div className="reg-brand-icon">
              <span className="material-symbols-outlined">sports_soccer</span>
            </div>
            <span className="reg-brand-name">SportBooking</span>
          </div>

          <div className="reg-intro">
            <h2 className="reg-intro-h2">Tham gia cộng đồng SportBooking</h2>
            <p className="reg-intro-p">Khám phá và đặt chỗ tại những sân vận động tốt nhất khu vực của bạn.</p>
          </div>

          {error && <div className="reg-error-msg">{error}</div>}

          <form onSubmit={handleSubmit} className="reg-actual-form">
            <div className="reg-input-box">
              <label>Họ và tên</label>
              <div className="reg-input-inner">
                <span className="material-symbols-outlined icon-input">person</span>
                <input type="text" name="hoTen" placeholder="Nguyễn Văn A" value={formData.hoTen} onChange={handleChange} required />
              </div>
            </div>

            <div className="reg-input-box">
              <label>Tên đăng nhập</label>
              <div className="reg-input-inner">
                <span className="material-symbols-outlined icon-input">account_circle</span>
                <input type="text" name="tenDangNhap" placeholder="username123" value={formData.tenDangNhap} onChange={handleChange} required />
              </div>
            </div>

            <div className="reg-grid-inputs">
              <div className="reg-input-box">
                <label>Email</label>
                <div className="reg-input-inner">
                  <span className="material-symbols-outlined icon-input">mail</span>
                  <input type="email" name="email" placeholder="example@gmail.com" value={formData.email} onChange={handleChange} required />
                </div>
              </div>
              <div className="reg-input-box">
                <label>Số điện thoại</label>
                <div className="reg-input-inner">
                  <span className="material-symbols-outlined icon-input">call</span>
                  <input type="tel" name="soDienThoai" placeholder="090 123 4567" value={formData.soDienThoai} onChange={handleChange} required />
                </div>
              </div>
            </div>

            <div className="reg-input-box">
              <label>Mật khẩu</label>
              <div className="reg-input-inner">
                <span className="material-symbols-outlined icon-input">lock</span>
                <input type="password" name="matKhau" placeholder="••••••••" value={formData.matKhau} onChange={handleChange} required />
              </div>
            </div>

            <div className="reg-input-box">
              <label>Xác nhận mật khẩu</label>
              <div className="reg-input-inner">
                <span className="material-symbols-outlined icon-input">lock_reset</span>
                <input type="password" name="confirmPassword" placeholder="••••••••" value={formData.confirmPassword} onChange={handleChange} required />
              </div>
            </div>

            <button type="submit" className="reg-btn-primary" disabled={loading}>
              {loading ? "ĐANG XỬ LÝ..." : "ĐĂNG KÝ NGAY"}
            </button>
          </form>

          <p className="reg-footer-link">
            Bạn đã có tài khoản? <Link to="/login">Đăng nhập ngay</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;