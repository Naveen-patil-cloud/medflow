import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Zap, Phone, MapPin, Activity, ShieldAlert, ChevronRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, addDoc, collection } from '../firebase';
import { toast } from 'react-hot-toast';

const Emergency = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(false);
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(3);

  const handleEmergencyBooking = async () => {
    if (!profile) {
      toast.error('Please sign in first');
      navigate('/login');
      return;
    }

    const subType = profile.subscription?.type || 'free';
    if (subType === 'free') {
      toast.error('Emergency Priority Booking is a PRO feature. Please upgrade your plan.');
      navigate('/plans');
      return;
    }
    
    setBooking(true);
    // Simulate finding nearest doctor
    setTimeout(async () => {
      try {
        await addDoc(collection(db, 'appointments'), {
          patientId: profile.uid,
          doctorId: 'emergency-doctor-id', // Mock ID
          patientName: profile.displayName,
          doctorName: 'Emergency Specialist',
          date: new Date().toISOString().split('T')[0],
          startTime: 'IMMEDIATE',
          status: 'confirmed',
          isEmergency: true,
          createdAt: new Date().toISOString(),
        });
        setSuccess(true);
        toast.success('Emergency appointment booked!');
      } catch (error) {
        toast.error('Emergency booking failed');
      } finally {
        setBooking(false);
      }
    }, 2000);
  };

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-20 min-h-screen flex flex-col items-center">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-2xl w-full text-center"
      >
        <div className="inline-flex p-6 bg-rose-100 rounded-full mb-8 animate-pulse">
          <AlertTriangle className="w-16 h-16 text-rose-600" />
        </div>
        <h1 className="text-4xl lg:text-6xl font-extrabold text-slate-900 mb-6">Emergency Assistance</h1>
        <p className="text-xl text-slate-600 mb-12">
          If you are experiencing a life-threatening emergency, please call <span className="text-rose-600 font-bold">911</span> immediately. 
          Otherwise, use our priority booking system to see a doctor instantly.
        </p>

        {!success ? (
          <div className="space-y-8">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleEmergencyBooking}
              disabled={booking}
              className="w-full py-8 bg-rose-600 text-white rounded-3xl font-black text-3xl shadow-2xl shadow-rose-200 hover:bg-rose-700 transition-all flex items-center justify-center gap-4 border-b-8 border-rose-800"
            >
              {booking ? 'FINDING DOCTOR...' : 'BOOK EMERGENCY NOW'}
              <Zap className="w-8 h-8 fill-white" />
            </motion.button>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { icon: Phone, title: "Ambulance", desc: "Call 911" },
                { icon: MapPin, title: "Nearest ER", desc: "0.8 km away" },
                { icon: ShieldAlert, title: "Priority", desc: "Top of queue" }
              ].map((item, i) => (
                <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100">
                  <item.icon className="w-8 h-8 text-rose-600 mx-auto mb-4" />
                  <h4 className="font-bold text-slate-900">{item.title}</h4>
                  <p className="text-slate-500 text-sm">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-10 rounded-3xl shadow-2xl border border-slate-100"
          >
            <div className="w-20 h-20 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-12 h-12 text-teal-600" />
            </div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Doctor Assigned!</h2>
            <p className="text-slate-500 mb-8">Dr. Sarah Johnson is ready to see you. Please proceed to the Downtown Emergency Clinic immediately.</p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={() => navigate('/dashboard')}
                className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
              >
                View Details
              </button>
              <button className="flex-1 py-4 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all flex items-center justify-center gap-2">
                <MapPin className="w-5 h-5" />
                Get Directions
              </button>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
};

export default Emergency;
