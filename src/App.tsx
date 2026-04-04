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
import { seedDoctors } from './lib/seedData';

const ProtectedRoute = ({ children, role, verifiedOnly }: { children: React.ReactNode, role?: string, verifiedOnly?: boolean }) => {
  const { user, profile, loading } = useAuth();
  
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (role && profile?.role !== role) return <Navigate to="/" />;
  if (verifiedOnly && profile?.role === 'doctor' && !profile?.isVerified) return <Navigate to="/doctor-verification" />;
  
  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-slate-50">
          <Navbar />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/emergency" element={<Emergency />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/plans" element={<Plans />} />
            <Route path="/doctors" element={<Doctors />} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/booking/:doctorId" element={<ProtectedRoute><Booking /></ProtectedRoute>} />
            <Route path="/doctor-dashboard" element={<ProtectedRoute role="doctor" verifiedOnly><DoctorDashboard /></ProtectedRoute>} />
            <Route path="/doctor-verification" element={<ProtectedRoute role="doctor"><DoctorVerification /></ProtectedRoute>} />
            <Route path="/doctor-settings" element={<ProtectedRoute role="doctor"><DoctorSettings /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          </Routes>
          <Toaster position="bottom-right" />
          
          {/* Seed Data Button (Dev Only) */}
          <button 
            onClick={() => seedDoctors()}
            className="fixed bottom-4 left-4 p-2 bg-slate-200 text-slate-500 rounded-lg text-xs opacity-50 hover:opacity-100 transition-opacity"
          >
            Seed Doctors
          </button>
        </div>
      </Router>
    </AuthProvider>
  );
}
