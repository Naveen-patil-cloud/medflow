import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Appointment, Notification as NotificationType } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, User, CheckCircle, XCircle, AlertCircle, ChevronRight, LayoutDashboard, Settings, Users, Zap, MapPin, ShieldCheck, TrendingUp, Bell, X } from 'lucide-react';
import { format, isToday, isTomorrow, getDay } from 'date-fns';
import { toast } from 'react-hot-toast';
import DoctorAvailabilityManager from '../components/DoctorAvailabilityManager';
import { useNavigate } from 'react-router-dom';
import { createNotification } from '../services/notificationService';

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

const DoctorDashboard = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'appointments' | 'availability'>('overview');
  const [notifications, setNotifications] = useState<NotificationType[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [todaySlots, setTodaySlots] = useState<string[]>([]);

  useEffect(() => {
    if (!profile) return;

    const fetchData = async () => {
      // Appointments
      const { data: appData } = await supabase.from('appointments').select('*').eq('doctorId', profile.uid);
      if (appData) {
        setAppointments((appData as Appointment[]).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      }
      setLoading(false);

      // Notifications
      const { data: notifData } = await supabase.from('notifications').select('*').eq('userId', profile.uid).order('createdAt', { ascending: false });
      if (notifData) setNotifications(notifData as NotificationType[]);

      // Load today's availability
      try {
        const { data: availData } = await supabase.from('availability').select('*').eq('doctorId', profile.uid).single();
        if (availData) {
          const todayIdx = getDay(new Date()).toString();
          const ws = availData.weeklySchedule || (availData.slots as any)?.weeklySchedule;
          const schedule = ws?.[todayIdx];
          if (schedule?.enabled) {
            const slots: string[] = [];
            schedule.slots?.forEach((s: any) => {
              slots.push(`${s.start} - ${s.end}`);
            });
            setTodaySlots(slots);
          }
        }
      } catch (e) {
        console.error('Failed to load availability', e);
      }
    };
    fetchData();

    // Realtime subscriptions
    const appChannel = supabase.channel('doctor-appointments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments', filter: `doctorId=eq.${profile.uid}` }, () => {
        supabase.from('appointments').select('*').eq('doctorId', profile.uid).then(({ data }) => {
          if (data) setAppointments((data as Appointment[]).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
        });
      })
      .subscribe();

    const notifChannel = supabase.channel('doctor-notifications')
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

  if (profile?.role === 'doctor' && !profile.isVerified) {
    return (
      <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto pb-20">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-12 rounded-[2.5rem] shadow-xl border border-slate-100 text-center"
        >
          <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <ShieldCheck className="w-10 h-10 text-amber-500" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Verification Required</h2>
          <p className="text-slate-500 max-w-md mx-auto mb-8">
            You need to be verified by our medical board before you can access the dashboard and manage appointments.
          </p>
          <button 
            onClick={() => navigate('/doctor-verification')}
            className="px-8 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-200"
          >
            Go to Verification
          </button>
        </motion.div>
      </div>
    );
  }

  const updateStatus = async (id: string, status: string, doctorNote?: string, suggestedTime?: string) => {
    try {
      const updateData: any = { status };
      if (doctorNote) updateData.doctorNote = doctorNote;
      if (suggestedTime) updateData.suggestedTime = suggestedTime;
      
      await supabase.from('appointments').update(updateData).eq('id', id);
      toast.success(`Appointment marked as ${status}`);
      
      // Get the appointment to find the patient ID
      const app = appointments.find(a => a.id === id);
      if (app) {
        if (status === 'confirmed') {
          await createNotification(
            app.patientId,
            '✅ Appointment Confirmed',
            `Your appointment with Dr. ${profile?.displayName} on ${app.date} at ${app.startTime} has been confirmed.`,
            'status_change',
            '/dashboard'
          );
          toast.success('Notification sent to patient: Appointment Confirmed!', { icon: '🔔' });
        } else if (status === 'cancelled') {
          await createNotification(
            app.patientId,
            '❌ Appointment Cancelled',
            `Your appointment with Dr. ${profile?.displayName} on ${app.date} has been cancelled.${doctorNote ? ` Note: ${doctorNote}` : ''}`,
            'status_change',
            '/dashboard'
          );
          toast.error('Notification sent to patient: Appointment Cancelled.', { icon: '🔔' });
        } else if (status === 'completed') {
          await createNotification(
            app.patientId,
            '🩺 Visit Completed',
            `Your visit with Dr. ${profile?.displayName} has been marked as completed. Please rate your experience!`,
            'status_change',
            '/dashboard'
          );
        }
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to update status');
    }
  };

  const [rescheduleData, setRescheduleData] = useState<{id: string, note: string, time: string} | null>(null);

  const todayApps = appointments.filter(app => isToday(new Date(app.date)) && app.status === 'confirmed');
  const pendingApps = appointments.filter(app => app.status === 'pending');
  const upcomingApps = appointments.filter(app => !isToday(new Date(app.date)) && new Date(app.date) > new Date() && app.status === 'confirmed');

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAllRead = async () => {
    if (profile) {
      await supabase.from('notifications').update({ read: true }).eq('userId', profile.uid).eq('read', false);
      toast.success('All notifications marked as read');
    }
  };

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Welcome back, Dr. {profile?.displayName}</h2>
          <p className="text-slate-500">You have {todayApps.length} appointments scheduled for today.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl">
            <button 
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${activeTab === 'overview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Overview
            </button>
            <button 
              onClick={() => setActiveTab('appointments')}
              className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${activeTab === 'appointments' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Appointments
            </button>
            <button 
              onClick={() => setActiveTab('availability')}
              className={`px-4 py-2 rounded-xl font-bold text-sm transition-all ${activeTab === 'availability' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Availability
            </button>
          </div>
          
          {/* ── NOTIFICATION BELL WITH DROPDOWN ── */}
          <div className="relative">
            <button 
              onClick={() => setShowNotifDropdown(!showNotifDropdown)}
              className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-700 hover:bg-slate-50 transition-all relative"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-rose-500 text-white text-[10px] flex items-center justify-center rounded-full font-bold">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            <AnimatePresence>
              {showNotifDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  className="absolute right-0 top-14 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-100 z-50 overflow-hidden"
                >
                  <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                    <h4 className="font-bold text-slate-900">Notifications</h4>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button onClick={handleMarkAllRead} className="text-xs font-bold text-teal-600 hover:underline">
                          Mark all read
                        </button>
                      )}
                      <button onClick={() => setShowNotifDropdown(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                        <X className="w-4 h-4 text-slate-400" />
                      </button>
                    </div>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.length > 0 ? notifications.slice(0, 10).map((n) => (
                      <div
                        key={n.id}
                        className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer ${
                          !n.read ? 'bg-teal-50/50' : ''
                        }`}
                        onClick={async () => {
                          if (n.id && !n.read) await markAsRead(n.id);
                          if (n.link) navigate(n.link);
                          setShowNotifDropdown(false);
                        }}
                      >
                        <div className="flex items-start gap-3">
                          {!n.read && <div className="w-2 h-2 bg-teal-500 rounded-full mt-2 flex-shrink-0" />}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{n.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{getRelativeTime(n.createdAt)}</p>
                          </div>
                        </div>
                      </div>
                    )) : (
                      <div className="p-8 text-center">
                        <Bell className="w-8 h-8 text-slate-200 mx-auto mb-2" />
                        <p className="text-slate-400 text-sm">No notifications</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div 
            key="overview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Stats Grid */}
            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: "Today's Appointments", value: todayApps.length, icon: Calendar, color: "bg-teal-50 text-teal-600" },
                { label: "Total Patients", value: "1,240", icon: Users, color: "bg-blue-50 text-blue-600" },
                { label: "Pending Requests", value: pendingApps.length, icon: AlertCircle, color: "bg-amber-50 text-amber-600" },
                { label: "Completed", value: appointments.filter(a => a.status === 'completed').length, icon: CheckCircle, color: "bg-indigo-50 text-indigo-600" }
              ].map((stat, i) => (
                <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100">
                  <div className={`p-3 rounded-2xl w-fit mb-4 ${stat.color}`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                  <p className="text-slate-500 font-medium">{stat.label}</p>
                  <h4 className="text-3xl font-bold text-slate-900 mt-1">{stat.value}</h4>
                </div>
              ))}
            </div>

            {/* Today's Schedule */}
            <div className="lg:col-span-2 space-y-8">
              {/* ── TODAY'S AVAILABLE SLOTS ── */}
              {todaySlots.length > 0 && (
                <section className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-teal-600" />
                      Today's Available Slots
                    </h3>
                    <button 
                      onClick={() => setActiveTab('availability')}
                      className="text-xs font-bold text-teal-600 hover:underline flex items-center gap-1"
                    >
                      Edit Schedule
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {todaySlots.map((slot, i) => (
                      <div key={i} className="px-4 py-2 bg-teal-50 text-teal-700 rounded-xl text-sm font-bold border border-teal-100">
                        {slot}
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mt-3">
                    {todayApps.length} of your slots are booked today.
                  </p>
                </section>
              )}

              <section className="space-y-6">
                <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <AlertCircle className="w-6 h-6 text-amber-500" />
                  Pending Requests
                </h3>
                <div className="space-y-4">
                  {pendingApps.length > 0 ? pendingApps.map((app, i) => (
                    <div key={app.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100 flex flex-col sm:flex-row items-center gap-6">
                      <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0">
                        <User className="w-8 h-8 text-slate-400" />
                      </div>
                      <div className="flex-1 text-center sm:text-left">
                        <div className="flex items-center justify-center sm:justify-start gap-2">
                          <h4 className="text-xl font-bold text-slate-900">{app.patientName}</h4>
                          {app.isPriority && (
                            <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-widest rounded-md flex items-center gap-1">
                              <Zap className="w-3 h-3 fill-amber-700" />
                              Priority
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-center sm:justify-start gap-4 mt-2 text-slate-500">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span className="font-bold text-slate-700">{format(new Date(app.date), 'MMM do')}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span className="font-bold text-slate-700">{app.startTime}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => updateStatus(app.id!, 'confirmed')}
                          className="px-4 py-2 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 transition-all"
                        >
                          Accept
                        </button>
                        <button 
                          onClick={() => setRescheduleData({ id: app.id!, note: '', time: '' })}
                          className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl font-bold hover:bg-rose-100 transition-all"
                        >
                          Reject / Reschedule
                        </button>
                      </div>
                    </div>
                  )) : (
                    <p className="text-slate-400 text-center py-8 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">No pending requests</p>
                  )}
                </div>
              </section>

              <section className="space-y-6">
                <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-6 h-6 text-teal-600" />
                  Today's Schedule
                </h3>
                <div className="space-y-4">
                  {todayApps.length > 0 ? todayApps.map((app, i) => (
                    <div key={app.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100 flex flex-col sm:flex-row items-center gap-6">
                      <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0">
                        <User className="w-8 h-8 text-slate-400" />
                      </div>
                      <div className="flex-1 text-center sm:text-left">
                        <h4 className="text-xl font-bold text-slate-900">{app.patientName}</h4>
                        <div className="flex items-center justify-center sm:justify-start gap-4 mt-2 text-slate-500">
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span className="font-bold text-slate-700">{app.startTime}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <AlertCircle className="w-4 h-4" />
                            <span>{app.symptoms || 'Regular Checkup'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => updateStatus(app.id!, 'completed')}
                          className="p-3 bg-teal-50 text-teal-600 rounded-xl hover:bg-teal-100 transition-all"
                        >
                          <CheckCircle className="w-6 h-6" />
                        </button>
                        <button 
                          onClick={() => updateStatus(app.id!, 'cancelled')}
                          className="p-3 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-100 transition-all"
                        >
                          <XCircle className="w-6 h-6" />
                        </button>
                      </div>
                    </div>
                  )) : (
                    <div className="p-12 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-center">
                      <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500 font-medium">No appointments scheduled for today</p>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Upcoming */}
            <div className="lg:col-span-1 space-y-6">
              <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <LayoutDashboard className="w-6 h-6 text-blue-600" />
                Upcoming
              </h3>
              <div className="space-y-4">
                {upcomingApps.slice(0, 5).map((app, i) => (
                  <div key={app.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100">
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                        {isTomorrow(new Date(app.date)) ? 'Tomorrow' : format(new Date(app.date), 'MMM do')}
                      </span>
                      <span className="text-sm font-bold text-teal-600">{app.startTime}</span>
                    </div>
                    <h4 className="text-lg font-bold text-slate-900">{app.patientName}</h4>
                    <p className="text-sm text-slate-500 mt-1 truncate">{app.symptoms || 'Regular Checkup'}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'appointments' && (
          <motion.div 
            key="appointments"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-100 overflow-hidden"
          >
            <div className="p-8 border-b border-slate-100">
              <h3 className="text-2xl font-bold text-slate-900">All Appointments</h3>
              <p className="text-slate-500">View and manage your complete history of appointments.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 text-sm font-bold uppercase tracking-wider">
                    <th className="px-8 py-4">Patient</th>
                    <th className="px-8 py-4">Date & Time</th>
                    <th className="px-8 py-4">Status</th>
                    <th className="px-8 py-4">Symptoms</th>
                    <th className="px-8 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {appointments.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-8 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center">
                            <User className="w-5 h-5 text-slate-400" />
                          </div>
                          <p className="font-bold text-slate-900">{app.patientName}</p>
                        </div>
                      </td>
                      <td className="px-8 py-4">
                        <p className="font-bold text-slate-900">{format(new Date(app.date), 'MMM do, yyyy')}</p>
                        <p className="text-xs text-slate-500">{app.startTime}</p>
                      </td>
                      <td className="px-8 py-4">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                          app.status === 'confirmed' ? 'bg-teal-100 text-teal-700' : 
                          app.status === 'pending' ? 'bg-amber-100 text-amber-700' : 
                          app.status === 'completed' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="px-8 py-4 text-sm text-slate-600 max-w-xs truncate">
                        {app.symptoms || 'N/A'}
                      </td>
                      <td className="px-8 py-4">
                        <div className="flex items-center gap-2">
                          {app.status === 'pending' && (
                            <button 
                              onClick={() => updateStatus(app.id!, 'confirmed')}
                              className="p-2 bg-teal-50 text-teal-600 rounded-lg hover:bg-teal-100"
                            >
                              <CheckCircle className="w-5 h-5" />
                            </button>
                          )}
                          <button className="p-2 hover:bg-slate-100 rounded-lg text-slate-400">
                            <ChevronRight className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'availability' && (
          <motion.div 
            key="availability"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <DoctorAvailabilityManager />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reschedule Modal */}
      {rescheduleData && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white max-w-md w-full rounded-3xl p-8 shadow-2xl"
          >
            <h3 className="text-2xl font-bold text-slate-900 mb-6">Reject/Reschedule Appointment</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Reason/Suggestion</label>
                <textarea 
                  value={rescheduleData.note}
                  onChange={(e) => setRescheduleData({ ...rescheduleData, note: e.target.value })}
                  placeholder="e.g. I'm not available at this time. How about 4:00 PM?"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:border-teal-500 min-h-[100px]"
                />
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => {
                    updateStatus(rescheduleData.id, 'cancelled', rescheduleData.note);
                    setRescheduleData(null);
                  }}
                  className="flex-1 py-3 bg-rose-500 text-white rounded-xl font-bold hover:bg-rose-600 transition-all"
                >
                  Reject
                </button>
                <button 
                  onClick={() => {
                    updateStatus(rescheduleData.id, 'rescheduled', rescheduleData.note);
                    setRescheduleData(null);
                  }}
                  className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all"
                >
                  Reschedule
                </button>
              </div>
              <button 
                onClick={() => setRescheduleData(null)}
                className="w-full py-3 text-slate-400 font-bold hover:text-slate-600"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
