import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Stethoscope, LogOut, LayoutDashboard, ShieldCheck, MapPin, User, Menu, X, Home, Settings, Users, BarChart3, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar = () => {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  const isAdmin = profile?.role === 'admin';
  const isDoctor = profile?.role === 'doctor';

  const getDashboardPath = () => {
    if (isAdmin) return '/admin-dashboard';
    if (isDoctor) return '/doctor-dashboard';
    return '/patient-dashboard';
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

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {user && isAdmin ? (
              /* ── Admin-specific navigation ── */
              <>
                <Link to="/admin-dashboard" className="text-slate-600 hover:text-indigo-600 font-medium transition-colors flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4" />
                  Dashboard
                </Link>
                <Link to="/emergency" className="text-rose-600 hover:text-rose-700 font-bold transition-colors">Emergency</Link>
              </>
            ) : (
              /* ── Patient/Doctor/Guest navigation ── */
              <>
                <Link to="/doctors" className="text-slate-600 hover:text-teal-600 font-medium transition-colors">Find Doctors</Link>
                <Link to="/map" className="text-slate-600 hover:text-teal-600 font-medium transition-colors flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  Nearby
                </Link>
                <Link to="/plans" className="text-slate-600 hover:text-teal-600 font-medium transition-colors">Plans</Link>
                <Link to="/emergency" className="text-rose-600 hover:text-rose-700 font-bold transition-colors">Emergency</Link>
              </>
            )}

            {user ? (
              <div className="flex items-center gap-3">
                <Link 
                  to="/profile"
                  className="p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <User className="w-5 h-5" />
                </Link>
                {isDoctor && !profile?.isVerified ? (
                  <Link 
                    to="/doctor-verification"
                    className="px-4 py-2 bg-amber-100 text-amber-700 rounded-full font-bold text-sm hover:bg-amber-200 transition-all flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Verify Profile
                  </Link>
                ) : (
                  <Link 
                    to={getDashboardPath()}
                    className="p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                    title={isAdmin ? 'Admin Panel' : 'Dashboard'}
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

          {/* Mobile Menu Toggle */}
          <button 
            className="md:hidden p-2 hover:bg-slate-100 rounded-xl transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6 text-slate-600" /> : <Menu className="w-6 h-6 text-slate-600" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-t border-slate-100 overflow-hidden"
          >
            <div className="px-4 py-4 space-y-2">
              {user && isAdmin ? (
                <>
                  <Link to="/admin-dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-slate-700 hover:bg-slate-50 font-medium transition-colors">
                    <BarChart3 className="w-5 h-5 text-slate-400" /> Dashboard
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/doctors" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-slate-700 hover:bg-slate-50 font-medium transition-colors">
                    <Stethoscope className="w-5 h-5 text-slate-400" /> Find Doctors
                  </Link>
                  <Link to="/map" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-slate-700 hover:bg-slate-50 font-medium transition-colors">
                    <MapPin className="w-5 h-5 text-slate-400" /> Nearby
                  </Link>
                  <Link to="/plans" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-slate-700 hover:bg-slate-50 font-medium transition-colors">
                    <BarChart3 className="w-5 h-5 text-slate-400" /> Plans
                  </Link>
                </>
              )}
              <Link to="/emergency" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-rose-600 hover:bg-rose-50 font-bold transition-colors">
                Emergency
              </Link>

              {user ? (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-slate-700 hover:bg-slate-50 font-medium transition-colors">
                    <User className="w-5 h-5 text-slate-400" /> Profile
                  </Link>
                  <Link to={getDashboardPath()} onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-slate-700 hover:bg-slate-50 font-medium transition-colors">
                    <LayoutDashboard className="w-5 h-5 text-slate-400" /> {isAdmin ? 'Admin Panel' : 'Dashboard'}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-slate-700 hover:bg-slate-50 font-medium transition-colors"
                  >
                    <LogOut className="w-5 h-5 text-slate-400" /> Logout
                  </button>
                </div>
              ) : (
                <div className="pt-2 border-t border-slate-100">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-center px-6 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all"
                  >
                    Sign In
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
