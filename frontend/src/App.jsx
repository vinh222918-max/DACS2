import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Facilities from './pages/Facilities';
import FacilityDetails from './pages/FacilityDetails';
import MyBookings from './pages/MyBookings';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import FacilityOwnerDashboard from './pages/FacilityOwnerDashboard';
import CheckoutPage from './pages/CheckoutPage';  
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';


function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Navbar />
        <main className="app-main">
          <Routes>
            {/* --- Public Routes --- */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/facilities" element={<Facilities />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />

            {/* --- Member Routes --- */}
            <Route path="/facility/:maCumSan" element={<ProtectedRoute allowedRoles={['Customer', 'Owner', 'Admin']}><FacilityDetails /></ProtectedRoute>} />
            <Route path="/my-bookings" element={<ProtectedRoute allowedRoles={['Customer']}><MyBookings /></ProtectedRoute>} />
            <Route path="/checkout/:maDonDat" element={<ProtectedRoute allowedRoles={['Customer']}><CheckoutPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

            {/* --- Facility Owner Routes --- */}
            <Route path="/facility-owner" element={<ProtectedRoute allowedRoles={['Owner']}><FacilityOwnerDashboard /></ProtectedRoute>} />

            {/* --- Admin Routes --- CHÚ Ý CÓ DẤU * Ở ĐÂY */}
            <Route path="/admin/*" element={
              <ProtectedRoute allowedRoles={['Admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            } />

            {/* --- 404 Redirect --- */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;