import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true); 

  const performLogoutCleanup = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }, []);

const fetchProfile = useCallback(async () => {
  const currentToken = localStorage.getItem('token');
  if (!currentToken) return;

  try {
    const response = await authService.getProfile();
    const userData = response.data; // ✅ thêm .data
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  } catch (error) {
    if (error.response && error.response.status === 401) {
      performLogoutCleanup();
    }
  }
}, [performLogoutCleanup]);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        try {
          setUser(JSON.parse(storedUser)); // Hiện ngay user cũ trong khi chờ API
        } catch (e) {
          performLogoutCleanup();
        }
        await fetchProfile(); // ✅ FIX: await để đảm bảo role/data mới nhất trước khi loading = false
      }
      
      setLoading(false); // ✅ Chạy SAU khi fetchProfile hoàn tất
    };

    initAuth();
  }, [fetchProfile, performLogoutCleanup]);

// ✅ Sửa lại trong useAuth.jsx
const login = async (tenDangNhap, matKhau) => {
  try {
    const response = await authService.login(tenDangNhap, matKhau);
    const { token: newToken, user: userData } = response.data; // ✅ thêm .data
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  } catch (error) {
    throw error;
  }
};

const register = async (data) => {
  try {
    const response = await authService.register(data);
    const { token: newToken, user: userData } = response.data; // ✅ thêm .data
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  } catch (error) {
    throw error;
  }
};

  const logout = async () => {
    try {
      if (typeof authService.logout === 'function') {
        await authService.logout(); 
      }
    } catch (error) {
      console.error("Lỗi khi gọi API đăng xuất:", error);
    } finally {
      performLogoutCleanup();
    }
  };

  useEffect(() => {
    if (token) {
      const interval = setInterval(fetchProfile, 5 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [token, fetchProfile]);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, fetchProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};