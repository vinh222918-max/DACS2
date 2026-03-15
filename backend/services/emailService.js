const nodemailer = require('nodemailer');
require('dotenv').config();

// Configure email transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Verify connection
const verifyEmailConnection = async () => {
  try {
    await transporter.verify();
    console.log('✅ Email service connected');
  } catch (error) {
    console.warn('⚠️  Email service not configured (optional)');
  }
};

// Send booking confirmation
const sendBookingConfirmation = async (email, bookingData) => {
  const emailContent = `
    <h2>Xác Nhận Đặt Sân</h2>
    <p>Xin chào ${bookingData.hoTen},</p>
    <p>Đơn đặt sân của bạn đã được tạo thành công!</p>

    <h3>Chi Tiết Đơn Đặt:</h3>
    <ul>
      <li><strong>Sân:</strong> ${bookingData.tenSan}</li>
      <li><strong>Cơ Sở:</strong> ${bookingData.tenCumSan}</li>
      <li><strong>Ngày:</strong> ${bookingData.ngayDatSan}</li>
      <li><strong>Giờ:</strong> ${bookingData.gioBatDau} - ${bookingData.gioKetThuc}</li>
      <li><strong>Giá:</strong> ${bookingData.tongTien.toLocaleString()} VND</li>
      <li><strong>Trạng Thái:</strong> ${bookingData.trangThai}</li>
    </ul>

    <p><strong>Mã Đơn Đặt: #${bookingData.maDonDat}</strong></p>
    <p>Vui lòng giữ chỗ trong vòng 15 phút và hoàn tất thanh toán.</p>

    <p>Cảm ơn bạn đã sử dụng dịch vụ của chúng tôi!</p>
  `;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: '✅ Xác Nhận Đặt Sân - Hệ Thống Đặt Sân Thể Thao',
      html: emailContent
    });
    console.log(`📧 Booking confirmation sent to ${email}`);
  } catch (error) {
    console.error('❌ Error sending booking email:', error);
  }
};

// Send booking cancellation
const sendCancellationEmail = async (email, bookingData) => {
  const emailContent = `
    <h2>Hủy Đặt Sân</h2>
    <p>Xin chào ${bookingData.hoTen},</p>
    <p>Đơn đặt sân của bạn đã được hủy thành công.</p>

    <h3>Chi Tiết Đơn Đặt Bị Hủy:</h3>
    <ul>
      <li><strong>Sân:</strong> ${bookingData.tenSan}</li>
      <li><strong>Cơ Sở:</strong> ${bookingData.tenCumSan}</li>
      <li><strong>Ngày:</strong> ${bookingData.ngayDatSan}</li>
      <li><strong>Giờ:</strong> ${bookingData.gioBatDau} - ${bookingData.gioKetThuc}</li>
      <li><strong>Để Hoàn Tiền:</strong> ${bookingData.tongTien.toLocaleString()} VND</li>
    </ul>

    <p>Tiền của bạn sẽ được hoàn lại vào tài khoản trong 24-48 giờ.</p>
    <p>Cảm ơn, chúc bạn một ngày tốt lành!</p>
  `;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: '❌ Hủy Đặt Sân - Hệ Thống Đặt Sân Thể Thao',
      html: emailContent
    });
    console.log(`📧 Cancellation email sent to ${email}`);
  } catch (error) {
    console.error('❌ Error sending cancellation email:', error);
  }
};

// Send payment confirmation
const sendPaymentConfirmation = async (email, paymentData) => {
  const emailContent = `
    <h2>Xác Nhận Thanh Toán</h2>
    <p>Xin chào ${paymentData.hoTen},</p>
    <p>Thanh toán của bạn đã được xử lý thành công!</p>

    <h3>Chi Tiết Thanh Toán:</h3>
    <ul>
      <li><strong>Số Tiền:</strong> ${paymentData.soTien.toLocaleString()} VND</li>
      <li><strong>Phương Thức:</strong> ${paymentData.phuongThuc}</li>
      <li><strong>Thời Gian:</strong> ${new Date().toLocaleString('vi-VN')}</li>
      <li><strong>Mã Giao Dịch:</strong> ${paymentData.maGiaoDich}</li>
    </ul>

    <p>Đơn đặt sân của bạn đã được xác nhận!</p>
    <p>Cảm ơn bạn đã thanh toán!</p>
  `;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: '💳 Xác Nhận Thanh Toán - Hệ Thống Đặt Sân Thể Thao',
      html: emailContent
    });
    console.log(`📧 Payment confirmation sent to ${email}`);
  } catch (error) {
    console.error('❌ Error sending payment email:', error);
  }
};

module.exports = {
  verifyEmailConnection,
  sendBookingConfirmation,
  sendCancellationEmail,
  sendPaymentConfirmation
};
