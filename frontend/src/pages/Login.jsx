import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './Login.css';

const Login = () => {
  const [username, setUsername] = useState(''); 
  const [matKhau, setMatKhau] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const savedUsername = localStorage.getItem('savedUsername');
    if (savedUsername) {
      setUsername(savedUsername);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, matKhau);
      if (rememberMe) {
        localStorage.setItem('savedUsername', username);
      } else {
        localStorage.removeItem('savedUsername');
      }
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Tên đăng nhập hoặc mật khẩu không chính xác');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">

      {/* CỘT TRÁI */}
      <div className="login-banner">
        <div className="banner-overlay-green"></div>
        <div className="banner-overlay-dark"></div>
        <img 
          src="https://images.unsplash.com/photo-1518605368461-1ee1117502cd?q=80&w=2070&auto=format&fit=crop" 
          alt="Background" 
          className="banner-image" 
        />
        <div className="banner-content">
          <div className="brand-logo">
            <div className="brand-icon">
              <span className="material-symbols-outlined">sports_soccer</span>
            </div>
            <span className="brand-name">SportBooking</span>
          </div>
          <h2 className="banner-title">Nâng tầm trải nghiệm thể thao của bạn.</h2>
          <p className="banner-desc">Khám phá và đặt sân dễ dàng chỉ trong vài lần chạm. Kết nối với cộng đồng đam mê vận động ngay hôm nay.</p>
        </div>
      </div>

      {/* CỘT PHẢI */}
      <div className="login-form-section">
        <div className="form-box">

          <div className="mobile-header">
            <span className="material-symbols-outlined icon-green">sports_soccer</span>
            <span className="mobile-brand">SportBooking</span>
          </div>

          <div className="form-titles">
            <h1 className="main-title">Chào mừng trở lại</h1>
            <p className="sub-title">Vui lòng nhập thông tin để truy cập tài khoản</p>
          </div>

          {error && (
            <div className="error-message">
              <span className="material-symbols-outlined">error</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="custom-form">

            {/* TÊN ĐĂNG NHẬP */}
            <div className="form-group">
              <label>Tên đăng nhập</label>
              <div className="input-with-icon">
                <span className="material-symbols-outlined left-icon">person</span>
                <div className="input-wrapper">
                  <input 
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Nhập tên đăng nhập" 
                  />
                </div>
              </div>
            </div>

            {/* MẬT KHẨU */}
            <div className="form-group">
              <div className="password-labels">
                <label>Mật khẩu</label>
                <Link to="/forgot-password" className="forgot-pw">Quên mật khẩu?</Link>
              </div>
              <div className="input-with-icon">
                <span className="material-symbols-outlined left-icon">lock</span>
                <div className="input-wrapper">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    required
                    value={matKhau}
                    onChange={(e) => setMatKhau(e.target.value)}
                    placeholder="••••••••" 
                  />
                  <button 
                    type="button" 
                    className="toggle-pw-btn"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <span className="material-symbols-outlined">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* GHI NHỚ */}
            <div className="remember-row">
              <label className="checkbox-container">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span className="remember-text">Ghi nhớ tôi</span>
              </label>
            </div>

            {/* NÚT ĐĂNG NHẬP */}
            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  Đăng nhập
                  <span className="material-symbols-outlined arrow-icon">arrow_forward</span>
                </>
              )}
            </button>

          </form>

          <div className="register-hint">
            Bạn chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;