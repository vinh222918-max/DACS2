import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { facilityService } from '../services/api';
import './Home.css';

const Home = () => {
  const { user } = useAuth();
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFacilities = async () => {
      try {
        const res = await facilityService.getAll();
        // API trả về: { success, message, data: { data: [...], page, limit } }
        // Response interceptor đã unwrap 1 lần → res = { success, message, data: { data: [...] } }
        setFacilities(res.data?.data || res.data || []);
     
      } catch (err) {
        console.error("Lỗi fetch sân:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchFacilities();
  }, []);

  return (
    <main className="home-container">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-banner">
          <div className="hero-bg-wrapper">
            <img
              src="https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=2000"
              className="hero-img"
              alt="stadium"
            />
            <div className="hero-overlay"></div>
          </div>

          <div className="hero-content">
            <span className="promo-badge">Khuyến mãi hè 2026</span>
            <h2 className="hero-title">Sẵn sàng cho trận cầu đỉnh cao?</h2>
            <p className="hero-subtitle">Khám phá hàng ngàn sân bóng đá, cầu lông, tennis chất lượng cao gần bạn. Đặt ngay chỉ trong 30 giây.</p>

            <div className="hero-actions">
              <Link to="/facilities" className="btn-primary-lg">
                Tìm sân ngay <span className="material-symbols-outlined">arrow_forward</span>
              </Link>

              {user?.maVaiTro === 2 && (
                <Link to="/owner/add-facility" className="btn-owner-outline">
                  <span className="material-symbols-outlined">add_circle</span>
                  Đăng sân của bạn
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Field Grid Section */}
      <section className="fields-section">
        <div className="section-header">
          <h3 className="section-title">Sân tiêu biểu tại khu vực</h3>
          <Link to="/facilities" className="link-view-all">Xem tất cả</Link>
        </div>

        {loading ? (
          <div className="loading-spinner">Đang tải danh sách sân...</div>
        ) : (
          <div className="fields-grid">
            {facilities.length > 0 ? (
              facilities.map(item => (
                <FieldCard key={item.MaCumSan} field={item} />
              ))
            ) : (
              <div className="empty-state">
                <span className="material-symbols-outlined">sentiment_dissatisfied</span>
                <p>Hiện chưa có sân nào khả dụng.</p>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
};

const FieldCard = ({ field }) => {
  const formatTime = (t) => {
    if (!t) return '—';
    if (String(t).includes('T')) return String(t).slice(11, 16);
    return String(t).slice(0, 5);
  };

  return (
    <div className="field-card-item">
      <div className="field-card-img">
        <img
          src={field.UrlHinhAnh || 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=400'}
          alt={field.TenCumSan}
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=400';
          }}
        />
        <div className="badge-hot">HOT</div>
        <button className="btn-heart">
          <span className="material-symbols-outlined">favorite</span>
        </button>
      </div>
      <div className="field-card-info">
        <div className="info-top">
          <h4>{field.TenCumSan}</h4>
          <div className="rating">
            <span className="material-symbols-outlined">star</span>
            <span>{field.DiemDanhGiaTrungBinh || '5.0'}</span>
          </div>
        </div>
        <p className="location-text">
          <span className="material-symbols-outlined">location_on</span>
          {field.QuanHuyen}, {field.TinhThanh}
        </p>
        <div className="info-bottom">
          <div className="price-box">
            <span className="sport-type">{field.TongSan || 0} sân</span>
            <p className="open-hours">
              {formatTime(field.GioMoCua)} - {formatTime(field.GioDongCua)}
            </p>
          </div>
          <Link to={`/facility/${field.MaCumSan}`} className="btn-book-small">
            <span className="material-symbols-outlined">calendar_add_on</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Home;