import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { facilityService } from '../services/api';
import './Facilities.css';

const Facilities = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(false);

  // Đọc filter từ URL query params (từ Navbar search hoặc filter nội bộ)
  const [filters, setFilters] = useState({
    tinhThanh: searchParams.get('tinhThanh') || '',
    quanHuyen: searchParams.get('quanHuyen') || '',
    monTheThao: searchParams.get('monTheThao') || '',
    ngay: searchParams.get('ngay') || '',
    page: 1
  });

  // Khi URL params thay đổi (ví dụ từ Navbar search), cập nhật filters
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      tinhThanh: searchParams.get('tinhThanh') || '',
      monTheThao: searchParams.get('monTheThao') || '',
      ngay: searchParams.get('ngay') || '',
      page: 1
    }));
  }, [searchParams]);

  // Khi filters thay đổi, cập nhật URL
  const updateFilter = (newFilters) => {
    const params = {};
    if (newFilters.tinhThanh) params.tinhThanh = newFilters.tinhThanh;
    if (newFilters.quanHuyen) params.quanHuyen = newFilters.quanHuyen;
    if (newFilters.monTheThao) params.monTheThao = newFilters.monTheThao;
    if (newFilters.ngay) params.ngay = newFilters.ngay;
    setSearchParams(params);
    setFilters({ ...newFilters, page: 1 });
  };

  const fetchFacilities = useCallback(async () => {
    setLoading(true);
    try {
      const response = await facilityService.getAllFacilities(filters);
      setFacilities(response.data?.data || response.data || []);
    } catch (error) {
      console.error('Lỗi khi tải danh sách sân:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchFacilities();
  }, [fetchFacilities]);

  const hasActiveFilters = filters.tinhThanh || filters.quanHuyen || filters.monTheThao || filters.ngay;

  return (
    <div className="facilities-container">
      <header className="mb-8">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white mb-2">
          Tìm Sân Thể Thao
        </h1>
        <p className="text-slate-500">Khám phá và đặt lịch tại các cụm sân chất lượng nhất gần bạn.</p>
      </header>

      {/* Bộ lọc */}
      <div className="search-section">
        <div className="filter-grid">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400">location_on</span>
            <input
              type="text"
              placeholder="Tỉnh/Thành phố..."
              value={filters.tinhThanh}
              onChange={(e) => updateFilter({ ...filters, tinhThanh: e.target.value })}
              className="filter-input w-full pl-10"
            />
          </div>

          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400">map</span>
            <input
              type="text"
              placeholder="Quận/Huyện..."
              value={filters.quanHuyen}
              onChange={(e) => updateFilter({ ...filters, quanHuyen: e.target.value })}
              className="filter-input w-full pl-10"
            />
          </div>

          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400">sports</span>
            <input
              type="text"
              placeholder="Môn thể thao..."
              value={filters.monTheThao}
              onChange={(e) => updateFilter({ ...filters, monTheThao: e.target.value })}
              className="filter-input w-full pl-10"
            />
          </div>

          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-slate-400">calendar_today</span>
            <input
              type="date"
              value={filters.ngay}
              onChange={(e) => updateFilter({ ...filters, ngay: e.target.value })}
              className="filter-input w-full pl-10"
            />
          </div>

          <button
            onClick={() => updateFilter({ tinhThanh: '', quanHuyen: '', monTheThao: '', ngay: '', page: 1 })}
            className="flex items-center justify-center gap-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-4 py-2.5 rounded-xl font-bold transition-all"
          >
            <span className="material-symbols-outlined text-xl">filter_alt_off</span>
            Xóa bộ lọc
          </button>
        </div>

        {/* Hiển thị filter đang active */}
        {hasActiveFilters && (
          <div className="active-filters">
            {filters.tinhThanh && <span className="filter-tag"><span className="material-symbols-outlined">location_on</span>{filters.tinhThanh}</span>}
            {filters.monTheThao && <span className="filter-tag"><span className="material-symbols-outlined">sports</span>{filters.monTheThao}</span>}
            {filters.ngay && <span className="filter-tag"><span className="material-symbols-outlined">calendar_today</span>{filters.ngay}</span>}
            {filters.quanHuyen && <span className="filter-tag"><span className="material-symbols-outlined">map</span>{filters.quanHuyen}</span>}
          </div>
        )}
      </div>

      {/* Danh sách */}
      {loading ? (
        <LoadingGrid />
      ) : facilities.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {facilities.map(facility => (
            <FacilityCard key={facility.MaCumSan} facility={facility} />
          ))}
        </div>
      )}
    </div>
  );
};

const FacilityCard = ({ facility }) => {
  const formatTime = (t) => {
    if (!t) return '—';
    if (String(t).includes('T')) return String(t).slice(11, 16);
    return String(t).slice(0, 5);
  };

  return (
    <Link to={`/facility/${facility.MaCumSan}`} className="facility-card">
      {/* ✅ Thay placeholder bằng ảnh thật */}
      <div className="facility-image-placeholder">
        {facility.UrlHinhAnh ? (
          <img
            src={facility.UrlHinhAnh}
            alt={facility.TenCumSan}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
        ) : null}
        <span
          className="material-symbols-outlined text-5xl"
          style={{ display: facility.UrlHinhAnh ? 'none' : 'flex' }}
        >
          image
        </span>
      </div>

      <div className="facility-content">
        <div className="flex justify-between items-start mb-3">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">
            {facility.TenCumSan}
          </h2>
          <div className="rating-badge">
            <span className="material-symbols-outlined text-sm">star</span>
            {facility.DiemDanhGiaTrungBinh || '5.0'}
          </div>
        </div>
        <div className="space-y-2 mb-6">
          <div className="facility-tag">
            <span className="material-symbols-outlined text-lg text-primary">location_on</span>
            <span className="truncate">{facility.QuanHuyen}, {facility.TinhThanh}</span>
          </div>
          <div className="facility-tag">
            <span className="material-symbols-outlined text-lg text-primary">schedule</span>
            {/* ✅ Fix giờ hiển thị */}
            <span>{formatTime(facility.GioMoCua)} - {formatTime(facility.GioDongCua)}</span>
          </div>
          <div className="facility-tag">
            <span className="material-symbols-outlined text-lg text-primary">stadium</span>
            <span>{facility.TongSan} sân</span>
          </div>
        </div>
        <div className="flex items-center justify-between pt-4 border-t border-slate-50 dark:border-slate-800">
          <span className="text-xs text-slate-400 font-medium">
            {facility.TongSoDanhGia || 0} lượt đánh giá
          </span>
          <button className="btn-view-detail">Xem chi tiết</button>
        </div>
      </div>
    </Link>
  );
};

const LoadingGrid = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
    {[1, 2, 3, 4, 5, 6].map(i => (
      <div key={i} className="bg-slate-100 dark:bg-slate-800 h-80 rounded-2xl animate-pulse"></div>
    ))}
  </div>
);

const EmptyState = () => (
  <div className="text-center py-20 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
    <span className="material-symbols-outlined text-6xl text-slate-300 mb-4">search_off</span>
    <h3 className="text-xl font-bold text-slate-500">Không tìm thấy sân phù hợp</h3>
    <p className="text-slate-400">Thử thay đổi bộ lọc hoặc tìm kiếm khu vực khác bạn nhé!</p>
  </div>
);

export default Facilities;