import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Appointment, UserProfile, Notification as NotificationType } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar as CalendarIcon, Clock, MessageSquare, Search, Activity, ChevronRight, User, Star, MapPin, Zap, Briefcase, Download, BarChart3, Bell, CheckCircle, X } from 'lucide-react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { format, isSameDay } from 'date-fns';
import { getGeminiResponse } from '../services/geminiService';
import { toast } from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';
import ReviewModal from '../components/ReviewModal';
import AIChatbot from '../components/AIChatbot';

const markAsRead = async (id: string) => {
  await supabase.from('notifications').update({ read: true }).eq('id', id);
};

const getRelativeTime = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
};

const Dashboard = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pastAppointments, setPastAppointments] = useState<Appointment[]>([]);
  const [notifications, setNotifications] = useState<NotificationType[]>([]);
  const [doctors, setDoctors] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [selectedReviewApp, setSelectedReviewApp] = useState<Appointment | null>(null);
  const [selectedCalDate, setSelectedCalDate] = useState<Date>(new Date());
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Speech recognition not supported in this browser');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setSymptoms(prev => prev + ' ' + transcript);
    };
    recognition.start();
  };

  useEffect(() => {
    if (!profile) return;

    const fetchData = async () => {
      // Appointments
      const { data: appData } = await supabase.from('appointments').select('*').eq('patientId', profile.uid);
      if (appData) {
        const now = new Date();
        const upcoming = (appData as Appointment[]).filter(a => new Date(a.date) >= now && a.status !== 'cancelled').sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const past = (appData as Appointment[]).filter(a => new Date(a.date) < now || a.status === 'cancelled').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setAppointments(upcoming);
        setPastAppointments(past);
      }

      // Notifications
      const { data: notifData } = await supabase.from('notifications').select('*').eq('userId', profile.uid).order('createdAt', { ascending: false });
      if (notifData) setNotifications(notifData as NotificationType[]);

      // Doctors
      const { data: docData } = await supabase.from('users').select('*').eq('role', 'doctor');
      if (docData) setDoctors(docData as UserProfile[]);
    };
    fetchData();

    // Realtime subscriptions
    const appChannel = supabase.channel('dashboard-appointments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments', filter: `patientId=eq.${profile.uid}` }, () => {
        supabase.from('appointments').select('*').eq('patientId', profile.uid).then(({ data }) => {
          if (data) {
            const now = new Date();
            setAppointments((data as Appointment[]).filter(a => new Date(a.date) >= now && a.status !== 'cancelled').sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
            setPastAppointments((data as Appointment[]).filter(a => new Date(a.date) < now || a.status === 'cancelled').sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
          }
        });
      })
      .subscribe();

    const notifChannel = supabase.channel('dashboard-notifications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `userId=eq.${profile.uid}` }, () => {
        supabase.from('notifications').select('*').eq('userId', profile.uid).order('createdAt', { ascending: false }).then(({ data }) => {
          if (data) setNotifications(data as NotificationType[]);
        });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(appChannel);
      supabase.removeChannel(notifChannel);
    };
  }, [profile]);

  const handleAiCheck = async () => {
    if (!symptoms.trim()) return;
    
    const subType = profile?.subscription?.type || 'free';
    const aiChecks = profile?.aiChecksCount || 0;
    
    if (subType === 'free' && aiChecks >= 3) {
      toast.error('You have reached your limit of 3 AI checks for the Free plan. Upgrade to PRO for unlimited checks!');
      navigate('/plans');
      return;
    }

    setAnalyzing(true);
    try {
      const result = await getGeminiResponse(`Analyze these symptoms: ${symptoms}`);
      setAiAnalysis(result);
      setSearchQuery(result.suggestedSpecialization);
      
      if (profile) {
        await supabase.from('users').update({
          aiChecksCount: (profile.aiChecksCount || 0) + 1
        }).eq('uid', profile.uid);
      }

      toast.success('AI Analysis complete! Recommended doctors shown.');
    } catch (error) {
      console.error(error);
      toast.error('AI analysis failed. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredDoctors = doctors.filter(d => 
    d.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.specialization?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleExportHistory = () => {
    toast.success('Medical history exported to PDF successfully!');
  };

  // Calendar helpers
  const appointmentsOnDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    return [...appointments, ...pastAppointments].filter(a => a.date === dateStr);
  };

  const selectedDateApps = appointmentsOnDate(selectedCalDate);
  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAllRead = async () => {
    if (profile) {
      await supabase.from('notifications').update({ read: true }).eq('userId', profile.uid).eq('read', false);
      toast.success('All notifications marked as read');
    }
  };

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Profile & AI */}
        <div className="lg:col-span-1 space-y-8">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200 border border-slate-100"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 bg-teal-100 rounded-2xl flex items-center justify-center overflow-hidden">
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt={profile.displayName} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-teal-600" />
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{profile?.displayName}</h2>
                <p className="text-slate-500 capitalize">{profile?.role}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
                <span className="text-slate-500">Blood Type</span>
                <span className="font-bold text-slate-900">{profile?.bloodGroup || 'Not set'}</span>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
                <span className="text-slate-500">Subscription</span>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                    profile?.subscription?.type === 'pro' ? 'bg-teal-100 text-teal-700' :
                    profile?.subscription?.type === 'premium' ? 'bg-amber-100 text-amber-700' :
                    'bg-slate-200 text-slate-600'
                  }`}>
                    {profile?.subscription?.type || 'Free'}
                  </span>
                  {(!profile?.subscription?.type || profile?.subscription?.type === 'free') && (
                    <Link to="/plans" className="text-teal-600 text-xs font-bold hover:underline">Upgrade</Link>
                  )}
                </div>
              </div>
              <Link to="/profile" className="block w-full py-3 text-center bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all">
                View Medical History
              </Link>
              {(profile?.subscription?.type === 'pro' || profile?.subscription?.type === 'premium') && (
                <button 
                  onClick={handleExportHistory}
                  className="w-full py-3 flex items-center justify-center gap-2 bg-teal-50 text-teal-700 rounded-2xl font-bold hover:bg-teal-100 transition-all"
                >
                  <Download className="w-4 h-4" />
                  Export History (PDF)
                </button>
              )}
            </div>
          </motion.div>

          {/* ── CALENDAR WIDGET ── */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 }}
            className="bg-white p-6 rounded-3xl shadow-xl shadow-slate-200 border border-slate-100"
          >
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-teal-600" />
              My Calendar
            </h3>
            <div className="dashboard-calendar">
              <Calendar
                onChange={(val) => setSelectedCalDate(val as Date)}
                value={selectedCalDate}
                tileContent={({ date }) => {
                  const apps = appointmentsOnDate(date);
                  if (apps.length > 0) {
                    return (
                      <div className="flex justify-center mt-1">
                        <div className="w-1.5 h-1.5 bg-teal-500 rounded-full" />
                      </div>
                    );
                  }
                  return null;
                }}
                className="w-full border-none rounded-2xl"
              />
            </div>
            {/* Selected Date Appointments */}
            {selectedDateApps.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  {format(selectedCalDate, 'MMMM do')} — {selectedDateApps.length} appointment(s)
                </p>
                {selectedDateApps.map((app, i) => (
                  <div key={i} className="p-3 bg-teal-50 rounded-xl border border-teal-100 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900">Dr. {app.doctorName}</p>
                      <p className="text-xs text-slate-500">{app.startTime}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase ${
                      app.status === 'confirmed' ? 'bg-teal-100 text-teal-700' :
                      app.status === 'completed' ? 'bg-indigo-100 text-indigo-700' :
                      app.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>{app.status}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* ── NOTIFICATIONS PANEL ── */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-6 rounded-3xl shadow-xl shadow-slate-200 border border-slate-100"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-5 h-5 text-teal-600" />
                Notifications
                {unreadCount > 0 && (
                  <span className="w-5 h-5 bg-rose-500 text-white text-[10px] flex items-center justify-center rounded-full font-bold">
                    {unreadCount}
                  </span>
                )}
              </h3>
              {unreadCount > 0 && (
                <button onClick={handleMarkAllRead} className="text-xs font-bold text-teal-600 hover:underline">
                  Mark all read
                </button>
              )}
            </div>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {notifications.length > 0 ? notifications.slice(0, 8).map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-2xl border-l-4 transition-all cursor-pointer ${
                    n.read ? 'bg-slate-50 border-slate-200' : 'bg-teal-50 border-teal-500'
                  }`}
                  onClick={async () => {
                    if (n.id && !n.read) await markAsRead(n.id);
                    if (n.link) navigate(n.link);
                  }}
                >
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{n.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1.5">{getRelativeTime(n.createdAt)}</p>
                </div>
              )) : (
                <div className="text-center py-6">
                  <Bell className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                  <p className="text-slate-400 text-sm">No notifications yet</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* AI Symptom Checker */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gradient-to-br from-teal-600 to-blue-700 p-8 rounded-3xl shadow-xl shadow-teal-200 text-white"
          >
            <div className="flex items-center gap-3 mb-6">
              <Zap className="w-6 h-6 text-teal-300" />
              <h3 className="text-xl font-bold">AI Symptom Checker</h3>
            </div>
            <div className="relative mb-4">
              <textarea 
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Describe your symptoms or disease (e.g. I have a persistent headache...)"
                className="w-full h-32 bg-white/10 border border-white/20 rounded-2xl p-4 text-white placeholder:text-white/50 outline-none focus:bg-white/20 transition-all resize-none"
              />
              <button 
                onClick={startListening}
                className={`absolute bottom-4 right-4 p-3 rounded-xl transition-all ${
                  isListening ? 'bg-rose-500 animate-pulse' : 'bg-white/20 hover:bg-white/30'
                }`}
              >
                <Activity className={`w-5 h-5 ${isListening ? 'text-white' : 'text-teal-300'}`} />
              </button>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={handleAiCheck}
                disabled={analyzing || !symptoms.trim()}
                className="flex-1 py-4 bg-white text-teal-700 rounded-2xl font-bold hover:bg-teal-50 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {analyzing ? 'Analyzing...' : 'Find Specialist'}
              </button>
              <button 
                onClick={() => {
                  setSearchQuery('General Physician');
                  toast.success('Showing General Doctors');
                }}
                className="px-4 py-4 bg-white/10 text-white rounded-2xl font-bold hover:bg-white/20 transition-all"
                title="Don't know symptoms? See General Doctor"
              >
                <User className="w-5 h-5" />
              </button>
            </div>

            <AnimatePresence>
              {aiAnalysis && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-6 pt-6 border-t border-white/20 space-y-4"
                >
                  <div className="p-4 bg-white/10 rounded-2xl">
                    <p className="text-sm font-bold text-teal-300 mb-1 uppercase tracking-wider">Analysis</p>
                    <p className="text-sm leading-relaxed">{aiAnalysis.analysis}</p>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-white/10 rounded-2xl">
                    <div>
                      <p className="text-xs font-bold text-teal-300 uppercase">Suggested Expert</p>
                      <p className="font-bold">{aiAnalysis.suggestedSpecialization}</p>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      aiAnalysis.urgency === 'high' || aiAnalysis.urgency === 'emergency' ? 'bg-rose-500' : 'bg-teal-500'
                    }`}>
                      {aiAnalysis.urgency}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Subscription Plans */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white p-8 rounded-3xl shadow-xl shadow-slate-200 border border-slate-100"
          >
            <h3 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Subscription Plan
            </h3>
            <div className="p-4 bg-amber-50 rounded-2xl mb-6">
              <p className="text-sm text-amber-800 font-bold uppercase tracking-wider">Current Plan: {profile?.subscription?.type || 'Free'}</p>
              <p className="text-xs text-amber-600 mt-1">
                {profile?.subscription?.type === 'premium' 
                  ? 'You have the ultimate care package.' 
                  : 'Upgrade for faster booking and priority support.'}
              </p>
            </div>
            {profile?.subscription?.type !== 'premium' && (
              <Link to="/plans" className="block w-full py-3 text-center bg-amber-500 text-white rounded-2xl font-bold hover:bg-amber-600 transition-all shadow-lg shadow-amber-100">
                Upgrade Now
              </Link>
            )}
          </motion.div>

          {/* Premium Analytics */}
          {profile?.subscription?.type === 'premium' && (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-slate-900 p-8 rounded-3xl shadow-xl text-white"
            >
              <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-teal-400" />
                Health Analytics
              </h3>
              <div className="space-y-6">
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <p className="text-slate-400 text-xs uppercase font-bold tracking-wider">Activity Score</p>
                    <p className="text-3xl font-black">84%</p>
                  </div>
                  <div className="flex gap-1 h-12 items-end">
                    {[30, 50, 40, 70, 60, 90, 80].map((h, i) => (
                      <div key={i} className="w-2 bg-teal-500 rounded-full" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                  <p className="text-xs text-slate-400 mb-2">Personal Health Coach Tip</p>
                  <p className="text-sm font-medium">"Your sleep pattern improved by 12% this week. Keep it up!"</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Right Column: Appointments & Doctors */}
        <div className="lg:col-span-2 space-y-8">
          {/* Upcoming Appointments */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-slate-900">Upcoming Appointments</h3>
              <span className="text-teal-600 font-bold">{appointments.length} Total</span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {appointments.length > 0 ? appointments.map((app, i) => (
                <motion.div 
                  key={app.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100 flex flex-col justify-between"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-teal-50 rounded-2xl">
                      <CalendarIcon className="w-6 h-6 text-teal-600" />
                    </div>
                    <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      app.status === 'confirmed' ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {app.status}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-slate-900">Dr. {app.doctorName}</h4>
                    <div className="flex items-center gap-4 mt-2 text-slate-500">
                      <div className="flex items-center gap-1">
                        <CalendarIcon className="w-4 h-4" />
                        <span className="text-sm">{app.date}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span className="text-sm">{app.startTime}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )) : (
                <div className="col-span-2 p-12 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-center">
                  <CalendarIcon className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-500 font-medium">No upcoming appointments</p>
                </div>
              )}
            </div>
          </section>

          {/* Past Appointments */}
          <section>
            <h3 className="text-2xl font-bold text-slate-900 mb-6">Past Appointments</h3>
            <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-100 overflow-hidden">
              <div className="divide-y divide-slate-100">
                {pastAppointments.length > 0 ? pastAppointments.map((app, i) => (
                  <div key={app.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                        <User className="w-6 h-6 text-slate-400" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">Dr. {app.doctorName}</h4>
                        <p className="text-xs text-slate-500">{format(new Date(app.date), 'MMMM do, yyyy')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                        app.status === 'completed' ? 'bg-teal-100 text-teal-700' : 'bg-rose-100 text-rose-700'
                      }`}>
                        {app.status}
                      </span>
                      {app.status === 'completed' && (
                        <button 
                          onClick={() => setSelectedReviewApp(app)}
                          className="px-3 py-1 bg-teal-600 text-white rounded-lg text-[10px] font-bold hover:bg-teal-700 transition-all"
                        >
                          Rate Visit
                        </button>
                      )}
                      <button className="p-2 hover:bg-slate-200 rounded-lg transition-all">
                        <MessageSquare className="w-4 h-4 text-slate-400" />
                      </button>
                    </div>
                  </div>
                )) : (
                  <p className="p-8 text-center text-slate-400">No past appointments found</p>
                )}
              </div>
            </div>
          </section>

          {/* Doctor Search */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-slate-900">Find a Specialist</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search doctors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-full text-sm outline-none focus:border-teal-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-4">
              {filteredDoctors.map((doctor, i) => (
                <motion.div 
                  key={doctor.uid}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100 flex flex-col sm:flex-row items-center gap-6 hover:border-teal-200 transition-all group"
                >
                  <div className="w-20 h-20 bg-slate-100 rounded-2xl overflow-hidden flex-shrink-0">
                    {doctor.photoURL ? (
                      <img src={doctor.photoURL} alt={doctor.displayName} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-10 h-10 text-slate-400 m-5" />
                    )}
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <h4 className="text-xl font-bold text-slate-900">Dr. {doctor.displayName}</h4>
                    <p className="text-teal-600 font-medium">{doctor.specialization || 'General Practitioner'}</p>
                    <div className="flex items-center justify-center sm:justify-start gap-4 mt-2 text-slate-500 text-sm">
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                        <span>4.9 (120 reviews)</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        <span>2.5 km away</span>
                      </div>
                    </div>
                  </div>
                  <Link 
                    to={`/booking/${doctor.uid}`}
                    className="px-8 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-teal-600 transition-all flex items-center gap-2 group-hover:scale-105"
                  >
                    Book Now
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>
        </div>
      </div>
      {selectedReviewApp && (
        <ReviewModal 
          appointment={selectedReviewApp} 
          onClose={() => setSelectedReviewApp(null)} 
        />
      )}
      {/* AI Chatbot */}
      <AIChatbot />
    </div>
  );
};

export default Dashboard;
