import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import './CheckoutPage.css'; // Import file CSS đã tách

const CheckoutPage = () => {
  const { maDonDat } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CreditCard');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    const fetchBookingDetails = async () => {
      try {
        const response = await api.get(`/payments/details/${maDonDat}`);
        setBooking(response.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Không thể tải chi tiết đơn');
      } finally {
        setLoading(false);
      }
    };
    fetchBookingDetails();
  }, [maDonDat, user, navigate]);

  const handlePayment = async () => {
    setProcessing(true);
    setError('');

    try {
      await api.post('/payments', {
        maDonDat: parseInt(maDonDat),
        phuongThuc: paymentMethod,
        soTien: booking.TongTien
      });
      alert('Thanh toán thành công! Bạn sẽ được chuyển về trang đơn hàng.');
      navigate('/my-bookings');
    } catch (err) {
      setError(err.response?.data?.message || 'Thanh toán thất bại. Vui lòng thử lại.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center min-h-[60vh]">
      <div className="animate-pulse text-slate-500 font-medium italic">Đang chuẩn bị hóa đơn...</div>
    </div>
  );

  if (!booking) return (
    <div className="text-center py-20">
      <div className="text-red-500 text-6xl mb-4">⚠️</div>
      <p className="text-xl font-bold">Không tìm thấy đơn hàng!</p>
      <button onClick={() => navigate('/my-bookings')} className="mt-4 text-blue-600 underline">Quay lại danh sách</button>
    </div>
  );

  return (
    <div className="checkout-container">
      <h1 className="checkout-title">
        <span className="material-symbols-outlined text-4xl text-blue-600">payments</span>
        Thanh toán đơn sân
      </h1>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg mb-8 flex items-center gap-3">
          <span className="material-symbols-outlined">error</span>
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        {/* Cột trái: Thông tin đơn hàng */}
        <div className="lg:col-span-3">
          <section className="checkout-card">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
               <span className="material-symbols-outlined text-slate-400">receipt_long</span>
               Chi tiết dịch vụ
            </h2>
            <div className="space-y-1">
              <InfoRow label="Sân" value={booking.TenSan} />
              <InfoRow label="Cơ sở" value={booking.TenCumSan} />
              <InfoRow label="Ngày đặt" value={new Date(booking.NgayDatSan).toLocaleDateString('vi-VN')} />
              <InfoRow label="Khung giờ" value={`${booking.GioBatDau} - ${booking.GioKetThuc}`} />
            </div>
            <div className="mt-8 pt-6 border-t flex justify-between items-center">
              <span className="text-lg font-bold">Tổng thanh toán:</span>
              <span className="text-3xl font-black text-blue-600">
                {booking.TongTien.toLocaleString()} <small className="text-sm">VND</small>
              </span>
            </div>
          </section>

          <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-xl p-6 flex gap-4">
             <span className="material-symbols-outlined text-blue-600">info</span>
             <p className="text-sm text-blue-800 dark:text-blue-300 leading-relaxed">
               Lưu ý: Đơn sân sẽ tự động bị hủy nếu không thanh toán trong vòng 30 phút. 
               Vui lòng không tắt trình duyệt khi giao diện thanh toán đang xử lý.
             </p>
          </div>
        </div>

        {/* Cột phải: Phương thức thanh toán */}
        <div className="lg:col-span-2">
          <section className="checkout-card">
            <h2 className="text-xl font-bold mb-6">Phương thức</h2>
            <div className="space-y-3">
              <PaymentOption 
                id="CreditCard" 
                label="Thẻ Visa/Mastercard" 
                icon="credit_card"
                selected={paymentMethod} 
                onChange={setPaymentMethod} 
              />
              <PaymentOption 
                id="BankTransfer" 
                label="Chuyển khoản QR" 
                icon="account_balance"
                selected={paymentMethod} 
                onChange={setPaymentMethod} 
              />
              <PaymentOption 
                id="EWallet" 
                label="Ví Momo/ZaloPay" 
                icon="account_balance_wallet"
                selected={paymentMethod} 
                onChange={setPaymentMethod} 
              />
            </div>

            <div className="button-group">
              <button 
                disabled={processing}
                onClick={handlePayment}
                className="btn-payment btn-primary-payment"
              >
                {processing ? 'Đang xác thực...' : 'Xác nhận thanh toán'}
              </button>
              <button 
                onClick={() => navigate('/my-bookings')}
                className="btn-payment btn-cancel-payment"
              >
                Hủy bỏ
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

// Component nhỏ hỗ trợ giao diện
const InfoRow = ({ label, value }) => (
  <div className="info-row">
    <span className="info-label">{label}</span>
    <span className="info-value">{value}</span>
  </div>
);

const PaymentOption = ({ id, label, icon, selected, onChange }) => (
  <label className={`payment-option ${selected === id ? 'payment-option-active' : 'border-slate-100 dark:border-slate-800'}`}>
    <input
      type="radio"
      name="payment"
      value={id}
      checked={selected === id}
      onChange={(e) => onChange(e.target.value)}
      className="payment-radio"
    />
    <span className="material-symbols-outlined mr-2 text-slate-500">{icon}</span>
    <span className="font-semibold text-sm">{label}</span>
  </label>
);

export default CheckoutPage;