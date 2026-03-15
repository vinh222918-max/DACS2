const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // 1. Cấu hình transporter (Người giao hàng - ở đây dùng Gmail)
  const transporter = nodemailer.createTransport({
    service: 'Gmail',
    auth: {
      user: process.env.EMAIL_USER, // Lấy email từ file .env
      pass: process.env.EMAIL_PASS, // Lấy mật khẩu ứng dụng từ file .env
    },
  });

  // 2. Nội dung bức thư
  const mailOptions = {
    from: 'SportBooking App <noreply@sportbooking.com>',
    to: options.email,
    subject: options.subject,
    html: options.html,
  };

  // 3. Thực hiện gửi mail
  await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;