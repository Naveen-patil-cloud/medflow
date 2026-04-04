import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Stethoscope, LogOut, LayoutDashboard, Calendar, Search, ShieldCheck, MapPin, User } from 'lucide-react';
import { motion } from 'framer-motion';

const Navbar = () => {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="p-2 bg-teal-500 rounded-xl group-hover:rotate-12 transition-transform duration-300">
              <Stethoscope className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-teal-600 to-blue-600">
              MedFlow AI
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link to="/doctors" className="text-slate-600 hover:text-teal-600 font-medium transition-colors">Find Doctors</Link>
            <Link to="/map" className="text-slate-600 hover:text-teal-600 font-medium transition-colors flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              Nearby
            </Link>
            <Link to="/plans" className="text-slate-600 hover:text-teal-600 font-medium transition-colors">Plans</Link>
            <Link to="/emergency" className="text-rose-600 hover:text-rose-700 font-bold transition-colors">Emergency</Link>
            {user ? (
              <div className="flex items-center gap-4">
                <Link 
                  to="/profile"
                  className="p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <User className="w-5 h-5" />
                </Link>
                {profile?.role === 'doctor' && !profile?.isVerified ? (
                  <Link 
                    to="/doctor-verification"
                    className="px-4 py-2 bg-amber-100 text-amber-700 rounded-full font-bold text-sm hover:bg-amber-200 transition-all flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Verify Profile
                  </Link>
                ) : (
                  <Link 
                    to={profile?.role === 'doctor' ? '/doctor-dashboard' : profile?.role === 'admin' ? '/admin' : '/dashboard'}
                    className="p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <LayoutDashboard className="w-5 h-5" />
                  </Link>
                )}
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-full hover:bg-slate-800 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <Link 
                to="/login"
                className="px-6 py-2 bg-teal-600 text-white rounded-full hover:bg-teal-700 transition-all shadow-lg shadow-teal-200"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
