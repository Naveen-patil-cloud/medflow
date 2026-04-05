import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { ShieldOff, ArrowRight, Home, Lock } from 'lucide-react';

const Unauthorized = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(8);

  const getDashboardPath = () => {
    if (!profile) return '/login';
    if (profile.role === 'admin') return '/admin-dashboard';
    if (profile.role === 'doctor') return '/doctor-dashboard';
    return '/patient-dashboard';
  };

  const getDashboardLabel = () => {
    if (!profile) return 'Login';
    return `${profile.role.charAt(0).toUpperCase() + profile.role.slice(1)} Dashboard`;
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate(getDashboardPath());
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [navigate, profile]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="max-w-md w-full text-center"
      >
        {/* Animated Shield Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 15 }}
          className="relative mx-auto mb-8"
        >
          <div className="w-28 h-28 mx-auto rounded-[2rem] bg-gradient-to-br from-rose-500 via-rose-600 to-red-700 flex items-center justify-center shadow-2xl shadow-rose-200">
            <ShieldOff className="w-14 h-14 text-white" />
          </div>
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.1, 0.3] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 w-28 h-28 mx-auto rounded-[2rem] bg-gradient-to-br from-rose-500 to-red-700"
            style={{ zIndex: -1 }}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h1 className="text-3xl font-black text-slate-900 mb-3">
            Unauthorized Access
          </h1>
          <p className="text-slate-500 text-lg mb-2">
            You don't have permission to view this page.
          </p>
          <p className="text-slate-400 text-sm mb-8">
            This area is restricted to authorized personnel only. You'll be redirected to your dashboard automatically.
          </p>
        </motion.div>

        {/* Countdown */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mb-8"
        >
          <div className="inline-flex items-center gap-3 bg-white rounded-2xl px-6 py-3 border border-slate-100 shadow-lg shadow-slate-100">
            <Lock className="w-4 h-4 text-slate-400" />
            <span className="text-sm text-slate-500">
              Redirecting in <span className="font-black text-slate-900 text-lg">{countdown}</span> seconds
            </span>
          </div>
        </motion.div>

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex flex-col sm:flex-row gap-3 justify-center"
        >
          <button
            onClick={() => navigate(getDashboardPath())}
            className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold text-sm hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 flex items-center justify-center gap-2"
          >
            Go to {getDashboardLabel()}
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-8 py-4 bg-white text-slate-600 rounded-2xl font-bold text-sm hover:bg-slate-100 transition-all border border-slate-200 flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            Home
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Unauthorized;
