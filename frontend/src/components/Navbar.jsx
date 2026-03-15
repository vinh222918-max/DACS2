import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './Navbar.css';

const SPORT_SUGGESTIONS = ['Bóng đá', 'Cầu lông', 'Tennis', 'Bóng rổ', 'Bóng chuyền', 'Pickleball'];

const LOCATION_SUGGESTIONS = [
  'Hà Nội', 'Hồ Chí Minh', 'Đà Nẵng', 'Cần Thơ',
  'Hải Phòng', 'Bình Dương', 'Đồng Nai', 'Huế'
];

const Navbar = () => {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState({ location: '', sport: '', date: '' });
  const [dropdown, setDropdown] = useState(null); // 'location' | 'sport' | null
  const searchRef = useRef(null);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (search.location) params.set('tinhThanh', search.location);
    if (search.sport) params.set('monTheThao', search.sport);
    if (search.date) params.set('ngay', search.date);
    setDropdown(null);
    navigate(`/facilities?${params.toString()}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSearch();
  };

  const filteredLocations = LOCATION_SUGGESTIONS.filter(l =>
    l.toLowerCase().includes(search.location.toLowerCase())
  );

  const filteredSports = SPORT_SUGGESTIONS.filter(s =>
    s.toLowerCase().includes(search.sport.toLowerCase())
  );

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-fixed">
      <div className="navbar-container">
        {/* Logo */}
        <Link to="/" className="navbar-logo">
          <span className="material-symbols-outlined logo-icon">sports_soccer</span>
          <span className="logo-text">Sport<span className="text-primary">Booking</span></span>
        </Link>

        {/* Search Bar */}
        <div className="search-bar-container" ref={searchRef}>
          <div className="search-bar-box">

            {/* Vị trí */}
            <div className="search-item" style={{ position: 'relative' }}>
              <span className="material-symbols-outlined">location_on</span>
              <input
                type="text"
                placeholder="Vị trí..."
                value={search.location}
                onChange={(e) => setSearch({ ...search, location: e.target.value })}
                onFocus={() => setDropdown('location')}
                onKeyDown={handleKeyDown}
              />
              {dropdown === 'location' && filteredLocations.length > 0 && (
                <ul className="search-dropdown">
                  {filteredLocations.map(loc => (
                    <li key={loc} onMouseDown={() => {
                      setSearch({ ...search, location: loc });
                      setDropdown(null);
                    }}>
                      <span className="material-symbols-outlined">location_on</span>
                      {loc}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Môn thể thao */}
            <div className="search-item border-x" style={{ position: 'relative' }}>
              <span className="material-symbols-outlined">sports_soccer</span>
              <input
                type="text"
                placeholder="Môn thể thao"
                value={search.sport}
                onChange={(e) => setSearch({ ...search, sport: e.target.value })}
                onFocus={() => setDropdown('sport')}
                onKeyDown={handleKeyDown}
              />
              {dropdown === 'sport' && filteredSports.length > 0 && (
                <ul className="search-dropdown">
                  {filteredSports.map(sport => (
                    <li key={sport} onMouseDown={() => {
                      setSearch({ ...search, sport });
                      setDropdown(null);
                    }}>
                      <span className="material-symbols-outlined">sports</span>
                      {sport}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Ngày/Giờ */}
            <div className="search-item hide-on-small">
              <span className="material-symbols-outlined">calendar_today</span>
              <input
                type="date"
                value={search.date}
                onChange={(e) => setSearch({ ...search, date: e.target.value })}
                onKeyDown={handleKeyDown}
              />
            </div>

            <button className="btn-search-icon" onClick={handleSearch}>
              <span className="material-symbols-outlined">search</span>
            </button>
          </div>
        </div>

        {/* Nav Links */}
        <div className="navbar-links">
          <Link to="/facilities" className="nav-item">Khám Phá</Link>

          {loading ? (
            <div className="auth-group" />
          ) : user ? (
            <div className="user-controls-wrapper">
              {user.maVaiTro === 1 && (
                <Link to="/admin" className="nav-item admin-badge">
                  <span className="material-symbols-outlined">admin_panel_settings</span>
                  Quản Trị
                </Link>
              )}
              {user.maVaiTro === 2 && (
                <Link to="/facility-owner" className="nav-item owner-badge">
                  <span className="material-symbols-outlined">domain</span>
                  Sân Của Tôi
                </Link>
              )}
              <div className="user-section">
                <Link to="/profile" className="nav-item user-profile-link">
                  <span className="material-symbols-outlined">account_circle</span>
                  <span className="user-name-text">{user.hoTen || 'Tài Khoản'}</span>
                </Link>
                <button onClick={handleLogout} className="btn-logout-nav" title="Đăng xuất">
                  <span className="material-symbols-outlined">logout</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="auth-group">
              <Link to="/login" className="nav-item">Đăng Nhập</Link>
              <Link to="/register" className="nav-item">Đăng Ký</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;