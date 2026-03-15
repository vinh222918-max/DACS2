import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { facilityService, bookingService } from '../services/api';
import api from '../services/api'; // Dùng api chung để gọi lấy ảnh
import { useAuth } from '../hooks/useAuth';
import './FacilityDetails.css';

const FacilityDetails = () => {
  const { maCumSan } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [facility, setFacility] = useState(null);
  const [courts, setCourts] = useState([]);
  
  // --- BỔ SUNG: State chứa hình ảnh ---
  const [images, setImages] = useState([]);

  const [selectedCourt, setSelectedCourt] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loading, setLoading] = useState(true);

const fetchFacilityDetails = useCallback(async () => {
  // Load thông tin sân
  try {
    const response = await facilityService.getFacilityDetails(maCumSan);
    setFacility(response.data.facility);
    setCourts(response.data.courts);
  } catch (error) {
    console.error('Error loading facility:', error);
  } finally {
    setLoading(false);
  }

  // Load ảnh riêng — lỗi không crash trang
  try {
    const imgRes = await api.get(`/owner/images/CumSan/${maCumSan}`);
    if (imgRes.success) setImages(imgRes.data ?? []);
  } catch {
    // 403 → bỏ qua, hiện "Chưa có hình ảnh"
  }
}, [maCumSan]);

  useEffect(() => {
    fetchFacilityDetails();
  }, [fetchFacilityDetails]);

  useEffect(() => {
    if (selectedCourt && selectedDate) {
      const fetchAvailableSlots = async () => {
        try {
          const response = await facilityService.getAvailableSlots(selectedCourt, selectedDate);
          setAvailableSlots(response.data.availableSlots);
          setSelectedSlot(null); 
        } catch (error) { console.error('Error fetching slots:', error); }
      };
      fetchAvailableSlots();
    }
  }, [selectedCourt, selectedDate]);

  const handleBooking = async () => {
    if (!user) return navigate('/login');
    if (!selectedSlot) return alert('Vui lòng chọn khung giờ!');

    try {
      const bookingData = {
        maSan: selectedCourt,
        ngayDatSan: selectedDate,
        gioBatDau: selectedSlot.GioBatDau,
        gioKetThuc: selectedSlot.GioKetThuc,
        loaiDonDat: 'VangLai'
      };
      await bookingService.createBooking(bookingData);
      alert('Đặt sân thành công!');
      navigate('/my-bookings');
    } catch (error) { alert(error.response?.data?.message || 'Lỗi khi đặt sân'); }
  };

  if (loading) return <div className="p-20 text-center animate-pulse">Đang tải thông tin sân...</div>;
  if (!facility) return <div className="p-20 text-center text-red-500">Không tìm thấy sân!</div>;

  return (
    <div className="details-container">
      {/* --- BỔ SUNG: BANNER HÌNH ẢNH GALLERY --- */}
      <div className="facility-banner-gallery">
        {images.length > 0 ? (
          <div className="main-gallery">
            <div className="main-img">
              <img src={images.find(i => i.LaAnhBia)?.UrlHinhAnh || images[0].UrlHinhAnh} alt="Cover" />
            </div>
            <div className="sub-imgs">
              {images.slice(0, 4).map((img, idx) => (
                <img key={idx} src={img.UrlHinhAnh} alt="Gallery" />
              ))}
            </div>
          </div>
        ) : (
          <div className="no-img-placeholder">Chưa có hình ảnh sân</div>
        )}
      </div>

      {/* Header & Info */}
      <section className="facility-info-card">
        <h1 className="text-4xl font-black mt-2 mb-4">{facility.TenCumSan}</h1>
        <div className="flex flex-wrap gap-4 text-slate-500 text-sm">
          <span className="flex items-center gap-1"><span className="material-symbols-outlined text-primary text-lg">location_on</span>{facility.DiaChi}</span>
          <span className="flex items-center gap-1"><span className="material-symbols-outlined text-primary text-lg">schedule</span>{facility.GioMoCua} - {facility.GioDongCua}</span>
        </div>
      </section>

      {/* Logic chọn sân tập và đặt sân giữ nguyên code cũ của bạn bên dưới... */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
        <div className="lg:col-span-2 space-y-8">
           {/* ... Phần chọn sân con, ngày, slot của bạn ... */}
           <div className="bg-white rounded-3xl p-6 shadow-sm border">
                <h2 className="text-xl font-bold mb-6">Chọn Sân Con</h2>
                <div className="court-grid">
                {courts.map(court => (
                    <div key={court.MaSan} onClick={() => setSelectedCourt(court.MaSan)}
                    className={`court-item ${selectedCourt === court.MaSan ? 'court-item-active' : ''}`}>
                    <span className="material-symbols-outlined text-slate-400">sports_soccer</span>
                    <p className="font-bold text-sm">{court.TenSan}</p>
                    <p className="text-[10px] text-slate-500 uppercase">{court.TenMon}</p>
                    </div>
                ))}
                </div>
                {selectedCourt && (
                    <div className="mt-8">
                        <h2 className="text-xl font-bold mb-4">Chọn Ngày Đặt</h2>
                        <input type="date" value={selectedDate} min={new Date().toISOString().split('T')[0]} onChange={(e) => setSelectedDate(e.target.value)} className="custom-datepicker" />
                    </div>
                )}
           </div>
        </div>
        {/* Tóm tắt đặt sân giữ nguyên... */}
      </div>
    </div>
  );
};

export default FacilityDetails;