import { useState, useEffect, useCallback } from 'react';
import { bookingService } from '../services/api';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './MyBookings.css';

const MyBookings = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [reviewData, setReviewData] = useState({ soSao: 5, noiDung: '' });

  const fetchBookings = useCallback(async () => {
    try {
      const response = await bookingService.getUserBookings();
      setBookings(response.data || []);
    } catch (error) {
      console.error('Lỗi khi tải đơn đặt:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchBookings();
  }, [user, navigate, fetchBookings]);

  const handleCancelBooking = async (maDonDat) => {
    if (!window.confirm('Bạn chắc chắn muốn hủy đơn đặt này?')) return;
    try {
      await bookingService.cancelBooking(maDonDat);
      alert('Đã hủy đơn thành công');
      fetchBookings();
    } catch (error) {
      alert(error.response?.data?.message || 'Lỗi khi hủy đơn');
    }
  };

  const handleSubmitReview = async (maDonDat) => {
    try {
      await bookingService.addReview(maDonDat, reviewData);
      alert('Cảm ơn bạn đã đánh giá!');
      setSelectedBooking(null);
      setReviewData({ soSao: 5, noiDung: '' });
      fetchBookings();
    } catch (error) {
      alert(error.response?.data?.message || 'Lỗi khi gửi đánh giá');
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'DaXacNhan': return 'status-confirmed';
      case 'HoanThanh': return 'status-completed';
      case 'DaHuy': return 'status-cancelled';
      default: return 'status-pending';
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      'ChoXacNhan': 'Chờ xác nhận',
      'DaXacNhan': 'Đã xác nhận',
      'HoanThanh': 'Đã hoàn thành',
      'DaHuy': 'Đã hủy'
    };
    return labels[status] || status;
  };

  if (loading) return <div className="p-20 text-center text-slate-500 animate-pulse">Đang tải lịch sử đơn đặt...</div>;

  return (
    <div className="bookings-container">
      <div className="flex items-center justify-between mb-10">
        <h1 className="text-4xl font-black text-slate-900 dark:text-white">Đơn Đặt Của Tôi</h1>
        <Link to="/facilities" className="flex items-center gap-2 text-blue-600 font-bold hover:underline">
           <span className="material-symbols-outlined">add_circle</span>
           Đặt thêm sân
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-800">
          <span className="material-symbols-outlined text-7xl text-slate-200 mb-4">calendar_today</span>
          <p className="text-xl text-slate-500 mb-6">Bạn chưa có lịch đặt sân nào.</p>
          <Link to="/facilities" className="bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold shadow-lg">
             Tìm sân ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map(booking => (
            <div key={booking.MaDonDat} className="booking-card">
              <div className="flex flex-col md:flex-row justify-between gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`status-badge ${getStatusClass(booking.TrangThaiDon)}`}>
                      {getStatusLabel(booking.TrangThaiDon)}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">#{booking.MaDonDat}</span>
                  </div>

                  <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-4">
                    {booking.TenCumSan}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8">
                    <InfoRow icon="stadium" label="Sân bóng" value={`${booking.TenSan} (${booking.TenMon})`} />
                    <InfoRow icon="calendar_month" label="Ngày chơi" value={booking.NgayDatSan} />
                    <InfoRow icon="schedule" label="Khung giờ" value={`${booking.GioBatDau} - ${booking.GioKetThuc}`} />
                    <InfoRow icon="payments" label="Thanh toán" value={`${booking.TongTien.toLocaleString()} đ`} isPrice />
                  </div>
                </div>

                <div className="flex flex-col justify-center gap-3 md:w-48">
                  {booking.TrangThaiDon === 'ChoXacNhan' && (
                    <button
                      onClick={() => handleCancelBooking(booking.MaDonDat)}
                      className="w-full py-3 rounded-xl font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors"
                    >
                      Hủy đơn
                    </button>
                  )}

                  {booking.TrangThaiDon === 'HoanThanh' && (
                    <button
                      onClick={() => setSelectedBooking(selectedBooking === booking.MaDonDat ? null : booking.MaDonDat)}
                      className="w-full py-3 rounded-xl font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 transition-colors flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-lg">rate_review</span>
                      Đánh giá
                    </button>
                  )}
                </div>
              </div>

              {/* Review Section */}
              {selectedBooking === booking.MaDonDat && (
                <div className="review-box">
                  <h3 className="font-bold text-lg mb-4">Trải nghiệm của bạn thế nào?</h3>
                  <div className="flex gap-2 mb-6">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setReviewData({ ...reviewData, soSao: star })}
                        className={`star-rating-btn ${reviewData.soSao >= star ? 'text-amber-400' : 'text-slate-300'}`}
                      >
                        {reviewData.soSao >= star ? '★' : '☆'}
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={reviewData.noiDung}
                    onChange={(e) => setReviewData({ ...reviewData, noiDung: e.target.value })}
                    placeholder="Sân có tốt không? Ánh sáng và dịch vụ thế nào..."
                    className="w-full p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 h-28 mb-4"
                  />

                  <div className="flex gap-3">
                    <button
                      onClick={() => handleSubmitReview(booking.MaDonDat)}
                      className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700"
                    >
                      Gửi đánh giá
                    </button>
                    <button
                      onClick={() => setSelectedBooking(null)}
                      className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-200"
                    >
                      Đóng
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Helper Component
const InfoRow = ({ icon, label, value, isPrice = false }) => (
  <div className="flex items-start gap-3">
    <span className="material-symbols-outlined text-slate-400 text-xl">{icon}</span>
    <div>
      <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold leading-none mb-1">{label}</p>
      <p className={`text-sm font-bold ${isPrice ? 'text-blue-600' : 'text-slate-700 dark:text-slate-200'}`}>
        {value}
      </p>
    </div>
  </div>
);

export default MyBookings;