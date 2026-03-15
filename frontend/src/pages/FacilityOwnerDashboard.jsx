import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import './FacilityOwnerDashboard.css';
import AdminPrices from './AdminPrices';


const FacilityOwnerDashboard = () => {
  const { user } = useAuth();
  const IMAGE_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5001';
  const formatTime = (t) => {
  if (!t) return '—';
  if (String(t).includes('T')) return String(t).slice(11, 16);
  return String(t).slice(0, 5);
};
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalStep, setModalStep] = useState(1);
  const [sports, setSports] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [newCumSanId, setNewCumSanId] = useState(null);
  const [addedCourts, setAddedCourts] = useState([]);
  const [viewingPrices, setViewingPrices] = useState(null);
  // --- THÊM STATE (Dòng 16) ---
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  const [viewingFacility, setViewingFacility] = useState(null);

  const [facilityForm, setFacilityForm] = useState({
    tenCumSan: '', diaChi: '', quanHuyen: '', tinhThanh: '',
    gioMoCua: '06:00', gioDongCua: '22:00',
    moTa: '', soDienThoaiLienHe: '' // Giữ nguyên trường này
  });
  const [courtForm, setCourtForm] = useState({ maMon: '', tenSan: '' });

  const [stats, setStats] = useState({ tongDoanhThu: 0, tongDonDat: 0, tongSoSan: 0, tongSoCoSo: 0 });
  const [myFacilities, setMyFacilities] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // ==========================================
  // FETCH DATA
  // ==========================================
  const fetchDashboardStats = useCallback(async () => {
    try {
      const res = await api.get('/owner/dashboard-stats');
      if (res.success) setStats(res.data);
    } catch (error) {
      console.error("Lỗi lấy stats:", error);
    }
  }, []);

  const fetchMyFacilities = useCallback(async () => {
    try {
      const res = await api.get('/owner/facilities');
      if (res.success) setMyFacilities(res.data);
    } catch (error) {
      console.error("Lỗi lấy danh sách sân:", error);
    }
  }, []);

  const fetchMyBookings = useCallback(async (ngay = '') => {
    try {
      const params = ngay ? { ngayTu: ngay, ngayDen: ngay } : {};
      const res = await api.get('/owner/bookings', { params });
      if (res.success) setMyBookings(res.data);
    } catch (error) {
      console.error("Lỗi lấy đơn đặt:", error);
    }
  }, []);

  const fetchSports = useCallback(async () => {
    try {
      const res = await api.get('/owner/sports');
      if (res.success) setSports(res.data);
    } catch (error) {
      console.error("Lỗi lấy môn thể thao:", error);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchDashboardStats(), fetchMyFacilities(), fetchMyBookings(), fetchSports()]);
      setLoading(false);
    };
    init();
  }, [fetchDashboardStats, fetchMyFacilities, fetchMyBookings, fetchSports]);

  // ==========================================
  // MODAL HANDLERS (Dòng 100)
  // ==========================================
  const handleOpenModal = () => {
    setModalStep(1);
    setIsEditing(false);
    setEditId(null);
    setNewCumSanId(null);
    setAddedCourts([]);
    setSelectedFiles([]);
    setPreviews([]);
    setFacilityForm({ 
      tenCumSan: '', diaChi: '', quanHuyen: '', tinhThanh: '', 
      gioMoCua: '06:00', gioDongCua: '22:00', 
      soDienThoaiLienHe: '' // Thêm reset sdt khi mở modal
    });
    setCourtForm({ maMon: '', tenSan: '' });
    setShowAddModal(true);
  };

// Chèn vào khoảng dòng 96
  const handleViewFacilityDetail = async (maCumSan) => {
    try {
      const res = await api.get(`/owner/facilities/${maCumSan}`);
      if (res.success) {
        setViewingFacility(res.data); // data gồm { facility, courts, prices }
      }
    } catch (error) {
      console.error("Lỗi lấy chi tiết:", error);
    }
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    fetchMyFacilities();
    fetchDashboardStats();
    if (viewingFacility) {
    api.get(`/owner/facilities/${viewingFacility.facility.MaCumSan}`)
      .then(res => { if (res.success) setViewingFacility(res.data); })
      .catch(() => {});
  }
  };

  // --- THÊM HÀM SỬA/XÓA (Dòng 115) ---
  const handleEditClick = (facility) => {
    setIsEditing(true);
    setEditId(facility.MaCumSan);
    setFacilityForm({
      tenCumSan: facility.TenCumSan,
      diaChi: facility.DiaChi,
      quanHuyen: facility.QuanHuyen || '',
      tinhThanh: facility.TinhThanh || '',
      gioMoCua:  formatTime(facility.GioMoCua)  || '06:00',
gioDongCua: formatTime(facility.GioDongCua) || '22:00',
      moTa: facility.MoTa || '',
      soDienThoaiLienHe: facility.SoDienThoaiLienHe || '' // Thêm lấy sdt khi sửa
    });
    setModalStep(1);
    setShowAddModal(true);
  };

  const handleDeleteFacility = async (id) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa cụm sân này?')) {
      try {
        const res = await api.delete(`/owner/facilities/${id}`);
        if (res.success) {
          alert('Xóa thành công');
          fetchMyFacilities();
        }
      } catch (error) {
        alert('Lỗi: ' + error.message);
      }
    }
  };

const handleCreateFacility = async (e) => {
  e.preventDefault();
  setSubmitting(true);
  try {
    let res;
    if (isEditing) {
      res = await api.put(`/owner/facilities/${editId}`, facilityForm);
    } else {
      res = await api.post('/owner/facilities', facilityForm);
    }
    
    if (res.success) {
      const maCumSanHienTai = isEditing ? editId : res.data.maCumSan;
      
      // --- THÊM LOGIC UPLOAD ẢNH CHO CỤM SÂN Ở ĐÂY ---
      if (selectedFiles.length > 0) {
        const formData = new FormData();
        // Nếu chỉ lấy 1 ảnh làm đại diện cụm sân
        formData.append('images', selectedFiles[0]); 
        formData.append('maThucThe', maCumSanHienTai);
        formData.append('loaiThucThe', 'CumSan'); // Lưu ý: Backend phải xử lý loaiThucThe này
        formData.append('laAnhBia', true);
        await api.post('/owner/images', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      }

      setNewCumSanId(maCumSanHienTai);
      setModalStep(2);
      setSelectedFiles([]); // Reset để bước 2 chọn ảnh khác cho sân tập
      setPreviews([]);
    }
  } catch (error) {
    alert(error.response?.data?.message || 'Lỗi khi lưu cụm sân');
  } finally {
    setSubmitting(false);
  }
};

  // --- HÀM XỬ LÝ ẢNH (Dòng 175) ---
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(prev => [...prev, ...files]);
    const newPreviews = files.map(file => URL.createObjectURL(file));
    setPreviews(prev => [...prev, ...newPreviews]);
  };

  const handleCreateCourt = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/owner/courts', {
        maCumSan: newCumSanId,
        maMon: parseInt(courtForm.maMon),
        tenSan: courtForm.tenSan
      });
      if (res.success) {
        if (selectedFiles.length > 0) {
            const formData = new FormData();
            selectedFiles.forEach(file => formData.append('images', file));
            formData.append('maThucThe', res.data.maSan);
            formData.append('loaiThucThe', 'SanTap');
            formData.append('laAnhBia', true);
            await api.post('/owner/images', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        }

        const tenMon = sports.find(s => s.MaMon === parseInt(courtForm.maMon))?.TenMon || '';
        setAddedCourts(prev => [...prev, { tenSan: courtForm.tenSan, tenMon }]);
        setCourtForm({ maMon: '', tenSan: '' });
        setSelectedFiles([]);
        setPreviews([]);
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Lỗi khi thêm sân tập');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (trangThai) => {
    const map = {
      'DangGiuCho': { label: 'Giữ chỗ', cls: 'warning' },
      'ChoDuyet':   { label: 'Chờ duyệt', cls: 'warning' },
      'DaXacNhan':  { label: 'Đã xác nhận', cls: 'success' },
      'HoanThanh':  { label: 'Hoàn thành', cls: 'success' },
      'DaHuy':      { label: 'Đã huỷ', cls: 'error' },
    };
    return map[trangThai] || { label: trangThai, cls: '' };
  };

  if (loading) return <div className="owner-loading"><span className="btn-spinner" style={{width:24,height:24,borderWidth:3}}></span><span style={{marginLeft:12}}>Đang tải dữ liệu...</span></div>;

  const renderContent = () => {
    switch (activeTab) {
     case 'facilities':
  if (viewingFacility) {
    return (
      <section className="tab-section">
        <div className="section-header-flex">
          <button className="link-view-all" onClick={() => setViewingFacility(null)}
            style={{cursor:'pointer', border:'none', background:'none'}}>
            ← Quay lại danh sách cụm sân
          </button>
          <h3>Danh sách sân tập của: {viewingFacility.facility.TenCumSan}</h3>
        </div>

        <div className="table-card">
          {/* ✅ Thêm header với nút thêm sân */}
          <div className="card-header-flex" style={{padding:'12px 16px', borderBottom:'1px solid #f1f5f9'}}>
            <span style={{fontSize:13, color:'#64748b'}}>
              {viewingFacility.courts.length} sân tập
            </span>
            <button className="btn-primary" style={{fontSize:13, padding:'6px 14px'}}
              onClick={() => {
                // Gán maCumSan và mở modal bước 2
                setNewCumSanId(viewingFacility.facility.MaCumSan);
                setAddedCourts([]);
                setCourtForm({ maMon: '', tenSan: '' });
                setSelectedFiles([]);
                setPreviews([]);
                setModalStep(2);
                setShowAddModal(true);
              }}>
              + Thêm sân tập
            </button>
          </div>

          <table className="owner-data-table">
            <thead>
              <tr>
                <th>Tên sân</th>
                <th>Môn thể thao</th>
                <th>Trạng thái</th>
                <th>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {viewingFacility.courts.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{textAlign:'center', color:'#94a3b8', padding:'2rem'}}>
                    Chưa có sân tập nào
                  </td>
                </tr>
              ) : viewingFacility.courts.map(court => (
                <tr key={court.MaSan}>
                  <td><strong>{court.TenSan}</strong></td>
                  <td>{court.TenMon}</td>
                  <td>
                    <span className={`status-badge ${court.TrangThaiSan === 'SanTrong' ? 'success' : 'warning'}`}>
                      {court.TrangThaiSan}
                    </span>
                  </td>
                  <td>
                    <button className="btn-delete-text" onClick={async () => {
                      if (!window.confirm(`Xóa sân "${court.TenSan}"?`)) return;
                      try {
                        const res = await api.delete(`/owner/courts/${court.MaSan}`);
                        if (res.success) {
                          // Reload chi tiết
                          const updated = await api.get(`/owner/facilities/${viewingFacility.facility.MaCumSan}`);
                          if (updated.success) setViewingFacility(updated.data);
                        }
                      } catch (err) {
                        alert('Lỗi xóa sân');
                      }
                    }}>Xóa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

        // GIAO DIỆN DANH SÁCH CỤM SÂN (GIỮ NGUYÊN CODE CỦA BẠN - CHỈ THÊM ẢNH VÀ CLICK)
        return (
          <section className="tab-section">
            <div className="section-header-flex">
              <h3>Quản lý danh sách sân ({myFacilities.length} cụm sân)</h3>
              <button className="btn-primary" onClick={handleOpenModal}>+ Thêm cụm sân mới</button>
            </div>
            <div className="facilities-grid">
              {myFacilities.length === 0 ? (
                <div className="empty-state">
                  <span className="material-symbols-outlined">stadium</span>
                  <h4>Chưa có sân nào</h4>
                </div>
              ) : myFacilities.map((f) => (
                <div key={f.MaCumSan} className="facility-card-item" onClick={() => handleViewFacilityDetail(f.MaCumSan)} style={{cursor:'pointer'}}>
                  <div className="facility-img-placeholder" style={{overflow:'hidden'}}>
                    {/* --- HIỆN ẢNH THẬT TỪ DB Ở ĐÂY --- */}
                    {f.UrlHinhAnh ? (
                      <img 
  // Nếu đã là link http (Cloudinary) thì dùng luôn, nếu không mới nối base_url
  src={f.UrlHinhAnh && f.UrlHinhAnh.startsWith('http') 
    ? f.UrlHinhAnh 
    : `${IMAGE_BASE_URL}${f.UrlHinhAnh}`} 
  alt={f.TenCumSan}
  style={{width:'100%', height:'100%', objectFit:'cover'}}
  onError={(e) => { e.target.src = 'https://placehold.co/600x400?text=No+Image'; }}
/>
                    ) : (
                      <span className="material-symbols-outlined">stadium</span>
                    )}
                  </div>
                  <div className="facility-card-info">
                    <h4>{f.TenCumSan}</h4>
                    <p>{f.DiaChi}{f.TinhThanh ? `, ${f.TinhThanh}` : ''}</p>
                    <p style={{marginBottom:4}}>
                      <span className={`status-badge ${f.TrangThaiHoatDong === 'DangHoatDong' ? 'success' : 'warning'}`}>
                        {f.TrangThaiHoatDong === 'DangHoatDong' ? 'Đang hoạt động' : f.TrangThaiHoatDong}
                      </span>
                      <span style={{marginLeft:8, fontSize:12, color:'#64748b'}}>• {f.TongSan} sân tập</span>
                    </p>
                    <p style={{fontSize:12, color:'#64748b', marginBottom:12}}>
                      ⭐ {f.DiemDanhGiaTrungBinh || 0} ({f.TongSoDanhGia || 0} đánh giá)
                    </p>
                    <div className="facility-actions">
                      {/* Thêm stopPropagation để khi bấm Sửa/Xóa không bị nhảy vào trang chi tiết */}
                      <button className="btn-edit-text" onClick={(e) => { e.stopPropagation(); handleEditClick(f); }}>Chỉnh sửa</button>
                      <button className="btn-delete-text" onClick={(e) => { e.stopPropagation(); handleDeleteFacility(f.MaCumSan); }}>Xoá</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'schedule':
        return (
          <section className="tab-section">
            <div className="section-header-flex">
              <h3>Lịch đặt sân ({myBookings.length} đơn)</h3>
              <input type="date" className="date-picker-input"
                value={selectedDate}
                onChange={e => { setSelectedDate(e.target.value); fetchMyBookings(e.target.value); }} />
            </div>
            <div className="table-card">
              {myBookings.length === 0 ? (
                <div className="empty-state" style={{border:'none', padding:'40px 20px'}}>
                  <span className="material-symbols-outlined">calendar_today</span>
                  <h4>Không có đơn đặt nào</h4>
                  <p>Chưa có đơn đặt sân trong ngày này</p>
                </div>
              ) : (
                <table className="owner-data-table">
                  <thead>
                    <tr>
                      <th>Người đặt</th>
                      <th>Liên hệ</th>
                      <th>Sân & Giờ</th>
                      <th>Tổng tiền</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myBookings.map((b) => {
                      const badge = getStatusBadge(b.TrangThaiDon);
                      return (
                        <tr key={b.MaDonDat}>
                          <td><strong>{b.HoTen || 'Khách vãng lai'}</strong></td>
                          <td>{b.SoDienThoai || b.Email || '—'}</td>
                          <td>
                            {b.TenCumSan} - {b.TenSan}<br/>
                            <small>{b.GioBatDau?.slice(0,5)} - {b.GioKetThuc?.slice(0,5)}</small>
                          </td>
                          <td><strong>{(b.TongTien || 0).toLocaleString()}đ</strong></td>
                          <td><span className={`status-badge ${badge.cls}`}>{badge.label}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        );

      case 'revenue':
        return (
          <section className="tab-section">
            <h3 style={{marginBottom:20}}>Báo cáo doanh thu</h3>
            <div className="stats-container" style={{padding:0, marginBottom:20}}>
              <StatCard icon="monetization_on" label="Tổng doanh thu" value={`${(stats.tongDoanhThu || 0).toLocaleString()}đ`} badge="Hoàn thành" />
              <StatCard icon="event_available" label="Tổng đơn đặt" value={`${stats.tongDonDat || 0} đơn`} badge="" />
              <StatCard icon="home_work" label="Cơ sở hoạt động" value={`${stats.tongSoCoSo || 0} cơ sở`} badge="" />
            </div>
            <div className="table-card">
              <div className="card-header-flex">
                <h3 className="card-title">Chi tiết theo cụm sân</h3>
              </div>
              {myFacilities.length === 0 ? (
                <p style={{color:'#888', padding:'16px 0'}}>Chưa có dữ liệu</p>
              ) : (
                <table className="owner-data-table">
                  <thead>
                    <tr>
                      <th>Cụm sân</th>
                      <th>Địa chỉ</th>
                      <th>Số sân</th>
                      <th>Đánh giá</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myFacilities.map(f => (
                      <tr key={f.MaCumSan}>
                        <td><strong>{f.TenCumSan}</strong></td>
                        <td>{f.TinhThanh}</td>
                        <td>{f.TongSan} sân</td>
                        <td>⭐ {f.DiemDanhGiaTrungBinh || 0} ({f.TongSoDanhGia || 0})</td>
                        <td><span className={`status-badge ${f.TrangThaiHoatDong === 'DangHoatDong' ? 'success' : 'warning'}`}>
                          {f.TrangThaiHoatDong === 'DangHoatDong' ? 'Hoạt động' : f.TrangThaiHoatDong}
                        </span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        );

        case 'prices':
  if (viewingPrices) {
    return (
      <AdminPrices
        maCumSan={viewingPrices.maCumSan}
        tenCumSan={viewingPrices.tenCumSan}
        courts={viewingPrices.courts}
        onBack={() => setViewingPrices(null)}
      />
    );
  }
  return (
    <section className="tab-section">
      <h3 style={{ marginBottom: 20 }}>Chọn cụm sân để quản lý giá</h3>
      <div className="facilities-grid">
        {myFacilities.map(f => (
          <div key={f.MaCumSan} className="facility-card-item"
            style={{ cursor: 'pointer' }}
            onClick={async () => {
              const res = await api.get(`/owner/facilities/${f.MaCumSan}`);
              if (res.success) setViewingPrices({
                maCumSan: f.MaCumSan,
                tenCumSan: f.TenCumSan,
                courts: res.data.courts
              });
            }}>
            <div className="facility-card-info">
              <h4>{f.TenCumSan}</h4>
              <p>{f.TinhThanh} • {f.TongSan} sân</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
      default:
        const recentBookings = myBookings.slice(0, 5);
        return (
          <>
            <section className="stats-container">
              <StatCard icon="monetization_on" label="Doanh thu" value={`${(stats.tongDoanhThu || 0).toLocaleString()}đ`} badge="" />
              <StatCard icon="event_available" label="Tổng đơn đặt" value={`${stats.tongDonDat || 0} lượt`} badge="" />
              <StatCard icon="stadium" label="Tổng số sân" value={`${stats.tongSoSan || 0} sân`} badge="" />
              <StatCard icon="home_work" label="Cơ sở hoạt động" value={`${stats.tongSoCoSo || 0} cơ sở`} badge="" />
            </section>
            <div className="dashboard-grid">
              <div className="table-card">
                <div className="card-header-flex">
                  <h3 className="card-title">Cụm sân của bạn</h3>
                  <button onClick={() => setActiveTab('facilities')} className="link-view-all">Xem tất cả</button>
                </div>
                {myFacilities.length === 0 ? (
                  <p style={{color:'#888', padding:'12px 0', fontSize:13}}>Chưa có sân nào</p>
                ) : (
                  <table className="owner-data-table">
                    <tbody>
                      {myFacilities.slice(0,4).map(f => (
                        <tr key={f.MaCumSan}>
                          <td><strong>{f.TenCumSan}</strong><br/><small>{f.TinhThanh}</small></td>
                          <td>{f.TongSan} sân</td>
                          <td>⭐ {f.DiemDanhGiaTrungBinh || 0}</td>
                          <td>
                            <span className={`status-badge ${f.TrangThaiHoatDong === 'DangHoatDong' ? 'success' : 'warning'}`}>
                              {f.TrangThaiHoatDong === 'DangHoatDong' ? 'Hoạt động' : 'Tạm dừng'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="table-card">
                <div className="card-header-flex">
                  <h3 className="card-title">Đơn đặt gần đây</h3>
                  <button onClick={() => setActiveTab('schedule')} className="link-view-all">Xem tất cả</button>
                </div>
                {recentBookings.length === 0 ? (
                  <p style={{color:'#888', padding:'12px 0', fontSize:13}}>Chưa có đơn đặt</p>
                ) : (
                  <table className="owner-data-table">
                    <tbody>
                      {recentBookings.map(b => {
                        const badge = getStatusBadge(b.TrangThaiDon);
                        return (
                          <tr key={b.MaDonDat}>
                            <td><strong>{b.HoTen || 'Khách'}</strong><br/><small>{b.TenSan}</small></td>
                            <td>{b.GioBatDau?.slice(0,5)} - {b.GioKetThuc?.slice(0,5)}</td>
                            <td><span className={`status-badge ${badge.cls}`}>{badge.label}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </>
        );
    }
  };

  return (
    <div className="owner-layout">
      <aside className="owner-sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo"><span className="material-symbols-outlined">sports_soccer</span></div>
          <div className="brand-text"><h1>SportAdmin</h1><p>Quản lý sân tập</p></div>
        </div>
        <nav className="sidebar-nav">
          {[
            { key: 'overview',    icon: 'dashboard',      label: 'Tổng quan' },
            { key: 'facilities',  icon: 'stadium',         label: 'Quản lý sân' },
            { key: 'schedule',    icon: 'calendar_month',  label: 'Đặt lịch' },
            { key: 'revenue',     icon: 'payments',        label: 'Doanh thu' },
            { key: 'prices', icon: 'payments', label: 'Quản lý giá' }
          ].map(tab => (
            <button key={tab.key}
              className={`nav-tab-btn ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}>
              <span className="material-symbols-outlined">{tab.icon}</span> {tab.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-card-mini">
            <div className="user-avatar-small">
              <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(user?.hoTen || 'Owner')}&background=16a34a&color=fff`} alt="Avatar" />
            </div>
            <div className="user-info-mini">
              <p className="user-name-mini">{user?.hoTen || 'Chủ sân'}</p>
              <p className="user-role-mini">Chủ sân</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="owner-content">
        <header className="content-header">
          <div className="header-title">
            <h2>{{ overview: 'Bảng điều khiển', facilities: 'Quản lý sân', schedule: 'Lịch đặt sân', revenue: 'Báo cáo tài chính' }[activeTab]}</h2>
          </div>
        </header>
        {renderContent()}
      </main>

      {/* ==================== MODAL 2 BƯỚC ==================== */}
      {showAddModal && (
        <div className="modal-overlay" onClick={e => e.target.className === 'modal-overlay' && handleCloseModal()}>
          <div className="modal-container">

            {/* Header */}
            <div className="modal-header">
              <div>
                <h3>{modalStep === 1 ? (isEditing ? 'Cập nhật cụm sân' : 'Bước 1: Tạo cụm sân') : 'Bước 2: Thêm sân tập'}</h3>
                <p style={{fontSize:13, color:'#888', margin:0}}>
                  {modalStep === 1 ? 'Nhập thông tin cơ bản của cụm sân' : `Thêm sân vào: ${facilityForm.tenCumSan}`}
                </p>
              </div>
              <button className="close-btn" onClick={handleCloseModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Step Indicator */}
            <div className="modal-steps">
              <div className="step-item">
                <div className={`step-circle ${modalStep === 1 ? 'active' : 'done'}`}>
                  {modalStep > 1
                    ? <span className="material-symbols-outlined" style={{fontSize:14}}>check</span>
                    : '1'}
                </div>
                <span className={`step-label ${modalStep === 1 ? 'active' : 'done'}`}>Tạo cụm sân</span>
              </div>
              <div className={`step-divider ${modalStep > 1 ? 'done' : ''}`}></div>
              <div className="step-item">
                <div className={`step-circle ${modalStep === 2 ? 'active' : ''}`}>2</div>
                <span className={`step-label ${modalStep === 2 ? 'active' : ''}`}>Thêm sân tập</span>
              </div>
            </div>

            {/* BƯỚC 1 */}
            {modalStep === 1 && (
              <form className="modal-form" onSubmit={handleCreateFacility}>
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label>Tên cụm sân *</label>
                    <input type="text" required placeholder="Ví dụ: Sân bóng đá Thành Công"
                      value={facilityForm.tenCumSan}
                      onChange={e => setFacilityForm(p => ({ ...p, tenCumSan: e.target.value }))} />
                  </div>
                  <div className="form-group full-width">
                    <label>Địa chỉ *</label>
                    <input type="text" required placeholder="Số nhà, tên đường"
                      value={facilityForm.diaChi}
                      onChange={e => setFacilityForm(p => ({ ...p, diaChi: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>Quận/Huyện</label>
                    <input type="text" placeholder="Quận/Huyện"
                      value={facilityForm.quanHuyen}
                      onChange={e => setFacilityForm(p => ({ ...p, quanHuyen: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>Tỉnh/Thành phố *</label>
                    <input type="text" required placeholder="Ví dụ: Cần Thơ"
                      value={facilityForm.tinhThanh}
                      onChange={e => setFacilityForm(p => ({ ...p, tinhThanh: e.target.value }))} />
                  </div>
                  {/* --- THÊM SỐ ĐIỆN THOẠI Ở ĐÂY --- */}
                  <div className="form-group">
                    <label>Số điện thoại liên hệ *</label>
                    <input type="text" required placeholder="Số điện thoại"
                      value={facilityForm.soDienThoaiLienHe}
                      onChange={e => setFacilityForm(p => ({ ...p, soDienThoaiLienHe: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>Giờ mở cửa *</label>
                    <input type="time" required value={facilityForm.gioMoCua}
                      onChange={e => setFacilityForm(p => ({ ...p, gioMoCua: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label>Giờ đóng cửa *</label>
                    <input type="time" required value={facilityForm.gioDongCua}
                      onChange={e => setFacilityForm(p => ({ ...p, gioDongCua: e.target.value }))} />
                  </div>
                  <div className="form-group full-width">
  <label>Hình ảnh đại diện Cụm sân</label>
  <input type="file" accept="image/*" onChange={handleFileChange} />
  {previews.length > 0 && modalStep === 1 && (
    <div className="preview-container" style={{marginTop: 10}}>
      <img src={previews[0]} alt="Preview" style={{width: 80, height: 80, borderRadius: 8}} />
    </div>
  )}
</div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-cancel" onClick={handleCloseModal}>Hủy</button>
                  <button type="submit" className="btn-save-modal" disabled={submitting}>
                    {submitting && <span className="btn-spinner"></span>}
                    {submitting ? 'Đang lưu...' : 'Tiếp theo →'}
                  </button>
                </div>
              </form>
            )}                     

            {/* BƯỚC 2 */}
            {modalStep === 2 && (
              <form className="modal-form" onSubmit={handleCreateCourt}>
                {addedCourts.length > 0 && (
                  <div className="added-courts-list">
                    <p className="added-courts-list-title">Đã thêm ({addedCourts.length} sân)</p>
                    {addedCourts.map((c, i) => (
                      <div key={i} className="added-court-item">
                        <span className="material-symbols-outlined">check_circle</span>
                        <span>{c.tenSan} — {c.tenMon}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label>Môn thể thao *</label>
                    <select required value={courtForm.maMon}
                      onChange={e => setCourtForm(p => ({ ...p, maMon: e.target.value }))}>
                      <option value="">-- Chọn môn thể thao --</option>
                      {sports.map(s => (
                        <option key={s.MaMon} value={s.MaMon}>{s.TenMon}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label>Tên sân *</label>
                    <input type="text" required placeholder="Ví dụ: Sân A1"
                      value={courtForm.tenSan}
                      onChange={e => setCourtForm(p => ({ ...p, tenSan: e.target.value }))} />
                  </div>

                  {/* --- THÊM PHẦN CHỌN ẢNH SÂN TẬP --- */}
                  <div className="form-group full-width">
                    <label>Hình ảnh sân tập (Chọn nhiều ảnh)</label>
                    <input type="file" multiple accept="image/*" onChange={handleFileChange} />
                    {previews.length > 0 && (
                      <div className="image-preview-grid" style={{display:'flex', gap:'10px', marginTop:'10px', overflowX:'auto', padding:'5px'}}>
                        {previews.map((url, i) => (
                          <div key={i} style={{position:'relative', flexShrink:0}}>
                            <img src={url} alt="" style={{width:'60px', height:'60px', objectFit:'cover', borderRadius:'4px', border:'1px solid #ddd'}} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-cancel" onClick={handleCloseModal}>
                    {addedCourts.length > 0 ? 'Hoàn thành' : 'Bỏ qua'}
                  </button>
                  <button type="submit" className="btn-save-modal" disabled={submitting}>
                    {submitting && <span className="btn-spinner"></span>}
                    {submitting ? 'Đang thêm...' : '+ Thêm sân'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ icon, label, value, badge, isWarning }) => (
  <div className="stat-card-item">
    <div className="stat-card-header">
      <div className="stat-icon-wrapper"><span className="material-symbols-outlined">{icon}</span></div>
      {badge && <span className={`stat-badge ${isWarning ? 'warning' : 'success'}`}>{badge}</span>}
    </div>
    <div className="stat-card-body">
      <p className="stat-card-label">{label}</p>
      <h3 className="stat-card-value">{value}</h3>
    </div>
  </div>
);

export default FacilityOwnerDashboard;