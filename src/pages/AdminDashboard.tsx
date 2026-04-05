import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { UserProfile, Appointment } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Calendar, ShieldCheck, Activity, TrendingUp, Search, CheckCircle, User, XCircle, ExternalLink, BarChart3, MessageSquare, Plus, ArrowUpRight, ArrowDownRight, Bell, Clock, Zap, Globe, UserPlus } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RPieChart, Pie, Cell, BarChart, Bar, Legend, LineChart, Line } from 'recharts';
import { toast } from 'react-hot-toast';
import UserManagementModal from '../components/UserManagementModal';
import AddUserModal from '../components/AddUserModal';
import IssueManagement from '../components/IssueManagement';
import { createNotification } from '../services/notificationService';

const AdminDashboard = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'verifications' | 'issues'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [showAddUser, setShowAddUser] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      const { data: usersData } = await supabase.from('users').select('*');
      if (usersData) setUsers(usersData as UserProfile[]);

      const { data: appointmentsData } = await supabase.from('appointments').select('*');
      if (appointmentsData) setAppointments(appointmentsData as Appointment[]);
      setLoading(false);
    };
    fetchData();

    // Realtime subscriptions
    const usersChannel = supabase.channel('admin-users')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
        supabase.from('users').select('*').then(({ data }) => { if (data) setUsers(data as UserProfile[]); });
      })
      .subscribe();

    const appointmentsChannel = supabase.channel('admin-appointments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, () => {
        supabase.from('appointments').select('*').then(({ data }) => { if (data) setAppointments(data as Appointment[]); });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(usersChannel);
      supabase.removeChannel(appointmentsChannel);
    };
  }, []);

  const [rejectionModal, setRejectionModal] = useState<{userId: string} | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const handleVerify = async (userId: string, approve: boolean, reason?: string) => {
    try {
      const { error } = await supabase
        .from('users')
        .update({
          isVerified: approve,
          verificationStatus: approve ? 'approved' : 'rejected',
          rejectionReason: approve ? '' : (reason || 'Your credentials could not be verified. Please re-upload clear documents.')
        })
        .eq('uid', userId);

      if (error) throw error;
      
      await createNotification(
        userId,
        approve ? '✅ Verification Approved' : '❌ Verification Rejected',
        approve 
          ? 'Congratulations! Your profile has been verified. You now have full access to the doctor dashboard.'
          : `Your verification was rejected. Reason: ${reason || 'Your credentials could not be verified.'}`,
        'verification',
        approve ? '/doctor-dashboard' : '/doctor-verification'
      );

      toast.success(approve ? 'Doctor approved!' : 'Doctor rejected');
      setRejectionModal(null);
      setRejectionReason('');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update verification status');
    }
  };

  const pendingVerifications = users.filter(u => u.role === 'doctor' && u.verificationStatus === 'pending');
  const doctorCount = users.filter(u => u.role === 'doctor').length;
  const patientCount = users.filter(u => u.role === 'patient').length;
  const adminCount = users.filter(u => u.role === 'admin').length;
  const verifiedDoctors = users.filter(u => u.role === 'doctor' && u.isVerified).length;

  const weeklyData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const result: { name: string; appointments: number; users: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      const dayStr = d.toISOString().split('T')[0];
      result.push({
        name: days[d.getDay()],
        appointments: appointments.filter(a => a.date === dayStr || a.createdAt?.startsWith(dayStr)).length,
        users: users.filter(u => u.createdAt?.startsWith(dayStr)).length,
      });
    }
    return result;
  }, [appointments, users]);

  const monthlyData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const result: { name: string; appointments: number; users: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthPrefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      result.push({
        name: months[d.getMonth()],
        appointments: appointments.filter(a => a.createdAt?.startsWith(monthPrefix) || a.date?.startsWith(monthPrefix)).length,
        users: users.filter(u => u.createdAt?.startsWith(monthPrefix)).length,
      });
    }
    return result;
  }, [appointments, users]);

  const [trendView, setTrendView] = useState<'weekly' | 'monthly'>('weekly');

  const roleDistribution = [
    { name: 'Patients', value: patientCount, color: '#0d9488' },
    { name: 'Doctors', value: doctorCount, color: '#3b82f6' },
    { name: 'Admins', value: adminCount, color: '#6366f1' },
  ];

  const statusData = [
    { name: 'Pending', value: appointments.filter(a => a.status === 'pending').length, fill: '#f59e0b' },
    { name: 'Confirmed', value: appointments.filter(a => a.status === 'confirmed').length, fill: '#3b82f6' },
    { name: 'Completed', value: appointments.filter(a => a.status === 'completed').length, fill: '#0d9488' },
    { name: 'Cancelled', value: appointments.filter(a => a.status === 'cancelled').length, fill: '#ef4444' },
  ];

  const todayStr = new Date().toISOString().split('T')[0];
  const todayAppointments = appointments.filter(a => a.date === todayStr).length;
  const recentUsers = users.filter(u => {
    const created = new Date(u.createdAt);
    return (Date.now() - created.getTime()) / (1000 * 60 * 60) <= 24;
  }).length;

  const completionRate = appointments.length > 0
    ? Math.round((appointments.filter(a => a.status === 'completed').length / appointments.length) * 100)
    : 0;

  const filteredUsers = users.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (searchQuery && !u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) && !u.email.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const TABS = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users, count: users.length },
    { id: 'verifications', label: 'Approvals', icon: ShieldCheck, count: pendingVerifications.length },
    { id: 'issues', label: 'Issues', icon: MessageSquare },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
          <p className="text-slate-500 font-medium">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Admin Dashboard</h2>
          <p className="text-slate-500">System overview, user management, and analytics.</p>
        </div>
        <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl overflow-x-auto">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`w-5 h-5 text-[10px] flex items-center justify-center rounded-full font-bold ${tab.id === 'verifications' ? 'bg-rose-500 text-white' : 'bg-slate-200 text-slate-600'}`}>{tab.count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div key="overview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Total Users', value: users.length, icon: Users, color: 'bg-blue-50 text-blue-600', trend: `+${recentUsers} today`, up: true },
                { label: 'Appointments', value: appointments.length, icon: Calendar, color: 'bg-teal-50 text-teal-600', trend: `${todayAppointments} today`, up: todayAppointments > 0 },
                { label: 'Verified Doctors', value: verifiedDoctors, icon: ShieldCheck, color: 'bg-indigo-50 text-indigo-600', trend: `${pendingVerifications.length} pending`, up: false },
                { label: 'Completion Rate', value: `${completionRate}%`, icon: Activity, color: 'bg-emerald-50 text-emerald-600', trend: completionRate >= 50 ? 'Healthy' : 'Needs attention', up: completionRate >= 50 },
              ].map((stat, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                  className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 rounded-2xl ${stat.color}`}><stat.icon className="w-6 h-6" /></div>
                    <div className={`flex items-center gap-1 text-xs font-bold ${stat.up ? 'text-teal-600' : 'text-amber-600'}`}>
                      {stat.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}{stat.trend}
                    </div>
                  </div>
                  <p className="text-slate-500 font-medium text-sm">{stat.label}</p>
                  <h4 className="text-3xl font-black text-slate-900 mt-1">{stat.value}</h4>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Active Patients', value: patientCount, icon: Users, color: 'text-teal-600 bg-teal-50 border-teal-100' },
                { label: 'Active Doctors', value: doctorCount, icon: Zap, color: 'text-blue-600 bg-blue-50 border-blue-100' },
                { label: 'New Users (24h)', value: recentUsers, icon: UserPlus, color: 'text-violet-600 bg-violet-50 border-violet-100' },
                { label: "Today's Appointments", value: todayAppointments, icon: Clock, color: 'text-amber-600 bg-amber-50 border-amber-100' },
              ].map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.05 }}
                  className={`flex items-center gap-3 p-4 rounded-2xl border ${m.color}`}>
                  <m.icon className="w-5 h-5 flex-shrink-0" />
                  <div><p className="text-lg font-black">{m.value}</p><p className="text-[11px] font-bold uppercase tracking-wider opacity-80">{m.label}</p></div>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100">
                <div className="flex items-center justify-between mb-8">
                  <div><h3 className="text-xl font-bold text-slate-900">Appointment Trends</h3><p className="text-sm text-slate-500">Real-time data</p></div>
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    <button onClick={() => setTrendView('weekly')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${trendView === 'weekly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Weekly</button>
                    <button onClick={() => setTrendView('monthly')} className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${trendView === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Monthly</button>
                  </div>
                </div>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendView === 'weekly' ? weeklyData : monthlyData}>
                      <defs>
                        <linearGradient id="colorApp" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0d9488" stopOpacity={0.3}/><stop offset="95%" stopColor="#0d9488" stopOpacity={0}/></linearGradient>
                        <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/><stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                      <Area type="monotone" dataKey="appointments" stroke="#0d9488" strokeWidth={3} fillOpacity={1} fill="url(#colorApp)" name="Appointments" />
                      <Area type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorUsers)" name="New Users" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100">
                <h3 className="text-xl font-bold text-slate-900 mb-2">User Distribution</h3>
                <p className="text-sm text-slate-500 mb-6">Breakdown by role</p>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RPieChart><Pie data={roleDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={5} dataKey="value">
                      {roleDistribution.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                    </Pie><Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} /></RPieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3 mt-4">
                  {roleDistribution.map((item, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} /><span className="text-sm font-medium text-slate-600">{item.name}</span></div>
                      <span className="font-bold text-slate-900">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100">
                <h3 className="text-xl font-bold text-slate-900 mb-6">Appointment Status</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]}>{statusData.map((entry, index) => (<Cell key={`status-cell-${index}`} fill={entry.fill} />))}</Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl shadow-slate-100">
                <h3 className="text-xl font-bold text-slate-900 mb-6">Recent Activity</h3>
                <div className="space-y-5 max-h-72 overflow-y-auto">
                  {appointments.slice(0, 8).map((app, i) => (
                    <div key={i} className="flex gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${app.status === 'completed' ? 'bg-teal-50' : app.status === 'cancelled' ? 'bg-rose-50' : app.status === 'confirmed' ? 'bg-blue-50' : 'bg-slate-100'}`}>
                        <Calendar className={`w-5 h-5 ${app.status === 'completed' ? 'text-teal-500' : app.status === 'cancelled' ? 'text-rose-500' : app.status === 'confirmed' ? 'text-blue-500' : 'text-slate-400'}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-slate-900 leading-tight truncate"><span className="font-bold">{app.patientName}</span> with <span className="font-bold">Dr. {app.doctorName}</span></p>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-xs text-slate-400">{app.date} at {app.startTime}</p>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${app.status === 'completed' ? 'bg-teal-100 text-teal-700' : app.status === 'cancelled' ? 'bg-rose-100 text-rose-700' : app.status === 'confirmed' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>{app.status}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {appointments.length === 0 && <p className="text-slate-400 text-center py-4">No recent appointments</p>}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'users' && (
          <motion.div key="users" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-100 overflow-hidden">
              <div className="p-8 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-bold text-slate-900">User Management</h3>
                  <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-bold">{filteredUsers.length} users</span>
                </div>
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button onClick={() => setShowAddUser(true)} className="px-5 py-2 bg-teal-600 text-white rounded-xl font-bold text-sm hover:bg-teal-700 transition-all shadow-lg shadow-teal-200 flex items-center gap-2"><Plus className="w-4 h-4" />Add User</button>
                  <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="px-4 py-2 bg-slate-50 border-none rounded-xl text-sm font-bold text-slate-600 outline-none">
                    <option value="all">All Roles</option><option value="patient">Patients</option><option value="doctor">Doctors</option><option value="admin">Admins</option>
                  </select>
                  <div className="relative flex-1 sm:flex-none">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input type="text" placeholder="Search users..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full sm:w-64 pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm outline-none focus:ring-2 focus:ring-teal-500/20 transition-all" />
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead><tr className="bg-slate-50 text-slate-500 text-sm font-bold uppercase tracking-wider">
                    <th className="px-8 py-4">User</th><th className="px-8 py-4">Role</th><th className="px-8 py-4">Status</th><th className="px-8 py-4">Joined</th><th className="px-8 py-4">Actions</th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((user, i) => (
                      <tr key={i} className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setSelectedUser(user)}>
                        <td className="px-8 py-4"><div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden">{user.photoURL ? <img src={user.photoURL} alt={user.displayName} className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-slate-400" />}</div>
                          <div><p className="font-bold text-slate-900">{user.displayName}</p><p className="text-xs text-slate-500">{user.email}</p></div>
                        </div></td>
                        <td className="px-8 py-4"><span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${user.role === 'admin' ? 'bg-indigo-100 text-indigo-700' : user.role === 'doctor' ? 'bg-teal-100 text-teal-700' : 'bg-blue-100 text-blue-700'}`}>{user.role}</span></td>
                        <td className="px-8 py-4"><div className="flex items-center gap-2"><div className={`w-2 h-2 rounded-full ${user.role === 'doctor' && !user.isVerified ? 'bg-amber-500' : 'bg-teal-500'}`} /><span className="text-sm text-slate-600 font-medium">{user.role === 'doctor' && !user.isVerified ? 'Unverified' : 'Active'}</span></div></td>
                        <td className="px-8 py-4 text-sm text-slate-500">{new Date(user.createdAt).toLocaleDateString()}</td>
                        <td className="px-8 py-4" onClick={e => e.stopPropagation()}><button onClick={() => setSelectedUser(user)} className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-100 transition-all">View Details</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredUsers.length === 0 && <div className="p-12 text-center text-slate-400"><Users className="w-12 h-12 mx-auto mb-4 text-slate-300" /><p className="font-bold">No users found</p></div>}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'verifications' && (
          <motion.div key="verifications" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-100 overflow-hidden">
              <div className="p-8 border-b border-slate-100"><h3 className="text-xl font-bold text-slate-900">Doctor Verification Requests</h3><p className="text-slate-500 mt-1">Review and approve doctor credentials.</p></div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead><tr className="bg-slate-50 text-slate-500 text-sm font-bold uppercase tracking-wider"><th className="px-8 py-4">Doctor</th><th className="px-8 py-4">Specialization</th><th className="px-8 py-4">License</th><th className="px-8 py-4">Document</th><th className="px-8 py-4">Actions</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingVerifications.map((doctor, i) => (
                      <tr key={i} className="hover:bg-slate-50 transition-colors">
                        <td className="px-8 py-4"><div className="flex items-center gap-3"><div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center overflow-hidden">{doctor.photoURL ? <img src={doctor.photoURL} alt={doctor.displayName} className="w-full h-full object-cover" /> : <User className="w-5 h-5 text-teal-600" />}</div><div><p className="font-bold text-slate-900">{doctor.displayName}</p><p className="text-xs text-slate-500">{doctor.email}</p></div></div></td>
                        <td className="px-8 py-4"><span className="text-sm font-medium text-slate-700">{doctor.specialization || 'N/A'}</span></td>
                        <td className="px-8 py-4"><span className="text-sm font-mono text-slate-600">{doctor.licenseNumber || 'N/A'}</span></td>
                        <td className="px-8 py-4">{doctor.verificationDocumentURL ? <a href={doctor.verificationDocumentURL} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-teal-600 hover:text-teal-700 font-bold text-sm"><ExternalLink className="w-4 h-4" />View Doc</a> : <span className="text-slate-400 text-sm">No document</span>}</td>
                        <td className="px-8 py-4"><div className="flex items-center gap-2">
                          <button onClick={() => handleVerify(doctor.uid, true)} className="px-4 py-2 bg-teal-600 text-white rounded-xl font-bold text-sm hover:bg-teal-700 transition-all flex items-center gap-1"><CheckCircle className="w-4 h-4" />Approve</button>
                          <button onClick={() => setRejectionModal({ userId: doctor.uid })} className="px-4 py-2 bg-rose-50 text-rose-600 rounded-xl font-bold text-sm hover:bg-rose-100 transition-all flex items-center gap-1"><XCircle className="w-4 h-4" />Reject</button>
                        </div></td>
                      </tr>
                    ))}
                    {pendingVerifications.length === 0 && <tr><td colSpan={5} className="px-8 py-16 text-center"><ShieldCheck className="w-12 h-12 text-teal-200 mx-auto mb-4" /><p className="text-slate-500 font-bold">No pending verification requests</p></td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="p-8 border-t border-slate-100">
                <h4 className="text-lg font-bold text-slate-900 mb-4">All Doctors Overview</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 bg-teal-50 rounded-2xl border border-teal-100 text-center"><p className="text-2xl font-black text-teal-700">{verifiedDoctors}</p><p className="text-xs font-bold text-teal-600 uppercase tracking-wider">Verified</p></div>
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 text-center"><p className="text-2xl font-black text-amber-700">{pendingVerifications.length}</p><p className="text-xs font-bold text-amber-600 uppercase tracking-wider">Pending</p></div>
                  <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100 text-center"><p className="text-2xl font-black text-rose-700">{users.filter(u => u.role === 'doctor' && u.verificationStatus === 'rejected').length}</p><p className="text-xs font-bold text-rose-600 uppercase tracking-wider">Rejected</p></div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'issues' && (
          <motion.div key="issues" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <IssueManagement />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{selectedUser && <UserManagementModal user={selectedUser} onClose={() => setSelectedUser(null)} onUpdate={() => setSelectedUser(null)} />}</AnimatePresence>
      <AnimatePresence>{showAddUser && <AddUserModal onClose={() => setShowAddUser(false)} onCreated={() => setShowAddUser(false)} />}</AnimatePresence>

      <AnimatePresence>
        {rejectionModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white rounded-[2.5rem] p-8 max-w-md w-full shadow-2xl">
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Reject Verification</h3>
              <p className="text-slate-500 mb-6">Please provide a reason for rejecting this doctor's verification request.</p>
              <textarea value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="e.g., License document is blurry..." className="w-full h-32 px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500 mb-6 resize-none" />
              <div className="flex gap-3">
                <button onClick={() => { setRejectionModal(null); setRejectionReason(''); }} className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-2xl font-bold hover:bg-slate-200 transition-all">Cancel</button>
                <button onClick={() => handleVerify(rejectionModal.userId, false, rejectionReason)} className="flex-1 py-3 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-200">Confirm Reject</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminDashboard;
