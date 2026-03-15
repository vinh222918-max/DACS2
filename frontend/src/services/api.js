import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request Interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    return Promise.reject(error);
  }
);

// --- AUTH SERVICE ---
export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (tenDangNhap, matKhau) => api.post('/auth/login', { tenDangNhap, matKhau }),
  getProfile: () => api.get('/auth/profile'),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data)
};

// --- FACILITY SERVICE ---
export const facilityService = {
  getAllFacilities: (params) => api.get('/facilities', { params }),
  getAll: (params) => api.get('/facilities', { params }),
  getFacilityDetails: (id) => api.get(`/facilities/${id}`),
  getDetails: (id) => api.get(`/facilities/${id}`),
  getAvailableSlots: (maSan, ngay) => api.get('/facilities/available-slots', {
    params: { maSan, ngayDatSan: ngay }
  }),
  getSlots: (maSan, ngay) => api.get('/facilities/available-slots', {
    params: { maSan, ngayDatSan: ngay }
  })
};

// --- BOOKING SERVICE ---
export const bookingService = {
  createBooking: (data) => api.post('/bookings', data),
  create: (data) => api.post('/bookings', data),
  getMyBookings: () => api.get('/bookings/user/bookings'),
  cancel: (id) => api.put(`/bookings/${id}/cancel`),
  addReview: (id, data) => api.post(`/bookings/review/${id}`, data)
};

export default api;