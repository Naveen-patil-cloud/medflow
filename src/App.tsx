import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Booking from './pages/Booking';
import Doctors from './pages/Doctors';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Emergency from './pages/Emergency';
import MapPage from './pages/MapPage';
import Profile from './pages/Profile';
import DoctorSettings from './pages/DoctorSettings';
import DoctorVerification from './pages/DoctorVerification';
import Plans from './pages/Plans';
import Unauthorized from './pages/Unauthorized';
import { seedDoctors } from './lib/seedData';

/**
 * Helper: returns the correct dashboard path for a given role.
 */
const getDashboardForRole = (role?: string) => {
  if (role === 'admin') return '/admin-dashboard';
  if (role === 'doctor') return '/doctor-dashboard';
  return '/patient-dashboard';
};

/**
 * ProtectedRoute with strict RBAC enforcement.
 * - If not authenticated → redirect to /login
 * - If role mismatch → redirect to /unauthorized
 * - If doctor route requires verification and doctor is unverified → redirect to /doctor-verification
 */
const ProtectedRoute = ({ children, role, verifiedOnly }: { children: React.ReactNode, role?: string, verifiedOnly?: boolean }) => {
  const { user, profile, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
          <p className="text-slate-500 font-medium">Loading...</p>
        </div>
      </div>
    );
  }
  
  if (!user) return <Navigate to="/login" />;
  
  // Strict role enforcement: if a specific role is required and doesn't match
  if (role && profile?.role !== role) {
    return <Navigate to="/unauthorized" />;
  }
  
  // Doctor verification check
  if (verifiedOnly && profile?.role === 'doctor' && !profile?.isVerified) {
    return <Navigate to="/doctor-verification" />;
  }
  
  return <>{children}</>;
};

/**
 * RoleRedirect: After login, redirects to the correct dashboard based on user role.
 * Used for /login route when user is already authenticated.
 */
const LoginGuard = ({ children }: { children: React.ReactNode }) => {
  const { user, profile, loading } = useAuth();
  
  if (loading) return null;
  if (user && profile) {
    return <Navigate to={getDashboardForRole(profile.role)} replace />;
  }
  
  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-slate-50">
          <Navbar />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<LoginGuard><Login /></LoginGuard>} />
            <Route path="/emergency" element={<Emergency />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/plans" element={<Plans />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            
            {/* Protected: Any authenticated user */}
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

            {/* Protected: Patient routes */}
            <Route path="/dashboard" element={<ProtectedRoute role="patient"><Dashboard /></ProtectedRoute>} />
            <Route path="/patient-dashboard" element={<ProtectedRoute role="patient"><Dashboard /></ProtectedRoute>} />
            <Route path="/booking/:doctorId" element={<ProtectedRoute><Booking /></ProtectedRoute>} />

            {/* Protected: Doctor routes */}
            <Route path="/doctor-dashboard" element={<ProtectedRoute role="doctor" verifiedOnly><DoctorDashboard /></ProtectedRoute>} />
            <Route path="/doctor-verification" element={<ProtectedRoute role="doctor"><DoctorVerification /></ProtectedRoute>} />
            <Route path="/doctor-settings" element={<ProtectedRoute role="doctor"><DoctorSettings /></ProtectedRoute>} />

            {/* Protected: Admin routes */}
            <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin-dashboard" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />

            {/* Catch-all: redirect to home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster position="bottom-right" />
        </div>
      </Router>
    </AuthProvider>
  );
}
