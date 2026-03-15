# Hệ Thống Đặt Sân Thể Thao (Sports Facility Booking System)

Một ứng dụng web full-stack để tìm kiếm, đặt sân thể thao và quản lý đơn đặt sân.

## Cấu Trúc Dự Án

```
DACS2/
├── backend/              # Node.js + Express API
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── .env
│   ├── package.json
│   └── server.js
└── frontend/            # React + Tailwind CSS
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   ├── services/
    │   ├── hooks/
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    └── package.json
```

## Yêu Cầu

- Node.js (v14+)
- SQL Server hoặc LocalDB
- npm hoặc yarn

## Hướng Dẫn Cài Đặt

### 1. Chuẩn Bị Database

```sql
-- Chạy SQL script từ file database.sql hoặc copy tất cả các CREATE TABLE statements
-- vào SQL Server Management Studio
```

### 2. Cài Đặt Backend

```bash
cd backend

# Cài đặt dependencies
npm install

# Cập nhật .env file với thông tin SQL Server của bạn
# SERVER=localhost
# DATABASE=QLSanTap
# USER=sa
# PASSWORD=your_password

# Chạy server
npm start
# Hoặc dùng nodemon để dev
npm run dev
```

Server sẽ chạy trên `http://localhost:5000`

### 3. Cài Đặt Frontend

```bash
cd frontend

# Cài đặt dependencies
npm install

# Chạy dev server
npm run dev
```

Frontend sẽ chạy trên `http://localhost:3000`

## Tính Năng

### ✅ Users
- [x] Đăng ký tài khoản
- [x] Đăng nhập
- [x] Quản lý hồ sơ
- [x] Ví điện tử (để mở rộng)

### ✅ Facilities
- [x] Tìm kiếm sân theo tỉnh/thành, quận/huyện
- [x] Xem chi tiết sân
- [x] Xem đánh giá và điểm sân
- [x] Xem khung giá theo giờ
- [x] Kiểm tra khung giờ trống

### ✅ Bookings
- [x] Đặt sân (chọn sân, ngày, giờ)
- [x] Xem đơn đặt của tôi
- [x] Hủy đơn đặt
- [x] Đánh giá sân sau khi sử dụng

## API Endpoints

### Authentication
- `POST /api/auth/register` - Đăng ký
- `POST /api/auth/login` - Đăng nhập
- `GET /api/auth/profile` - Lấy thông tin cá nhân

### Facilities
- `GET /api/facilities` - Lấy danh sách sân (hỗ trợ filter)
- `GET /api/facilities/:maCumSan` - Chi tiết sân
- `GET /api/facilities/available-slots` - Khung giờ trống

### Bookings
- `POST /api/bookings` - Tạo đơn đặt sân
- `GET /api/bookings/user/bookings` - Lấy đơn của user
- `PUT /api/bookings/:maDonDat/cancel` - Hủy đơn
- `POST /api/bookings/review/:maDonDat` - Thêm đánh giá

## Các Tính Năng Có Thể Mở Rộng

1. **Admin Dashboard** - Quản lý sân, chủ sân, doanh thu
2. **Payment Integration** - Tích hợp thanh toán (Stripe, Momo, etc.)
3. **Map Integration** - Bản đồ để hiện vị trí sân
4. **Email Notifications** - Thông báo qua email
5. **Push Notifications** - Thông báo trên ứng dụng
6. **Voucher Management** - Mã giảm giá
7. **Recurring Bookings** - Đặt sân định kỳ
8. **User Reviews & Ratings** - Hệ thống đánh giá nâng cao
9. **Mobile App** - Ứng dụng di động

## Tech Stack

### Backend
- Node.js + Express.js
- SQL Server / MSSQL
- JWT Authentication
- bcryptjs

### Frontend
- React 18
- React Router v6
- Tailwind CSS
- Axios
- Vite

## Lưu Ý Bảo Mật

- Luôn bảo vệ `.env` file
- Không commit `.env` file lên Git
- Sử dụng HTTPS trong production
- Validate tất cả input từ user
- Hash password trước khi lưu vào database

## Troubleshooting

### Lỗi kết nối database
- Kiểm tra SQL Server đang chạy
- Kiểm tra thông tin kết nối trong `.env`
- Kiểm tra tên database là "QLSanTap"

### CORS Error
- Đảm bảo backend chạy trên port 5000
- Frontend proxy được cấu hình đúng trong vite.config.js

### Vite proxy không hoạt động
- Xem lại cấu hình proxy trong `vite.config.js`
- Đảm bảo backend API endpoint là `/api`

## License

MIT
