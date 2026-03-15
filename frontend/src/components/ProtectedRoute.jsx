import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './ProtectedRoute.css'; // Import file CSS mới

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  // Hiển thị màn hình chờ khi đang check token
  if (loading) {
    return (
      <div className="protected-loading">
        <div className="spinner"></div>
        <p>Đang kiểm tra quyền truy cập...</p>
      </div>
    );
  }
  
  // Nếu chưa đăng nhập -> Đá về trang Login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // BỘ TỪ ĐIỂN: Dịch maVaiTro (số) sang Role (chữ)
  const roleMap = {
    1: 'Admin',
    3: 'Customer',
    2: 'Owner'
  };

  // Lấy ra tên Role hiện tại của user
  const currentUserRole = roleMap[user.maVaiTro];

  // Kiểm tra xem Role của user có nằm trong danh sách cho phép không
  if (allowedRoles && !allowedRoles.includes(currentUserRole)) {
    // Nếu không có quyền -> Đá về trang chủ
    return <Navigate to="/" replace />;
  }

  // Nếu qua hết các ải trên -> Cho phép vào xem nội dung
  return children;
};

export default ProtectedRoute;