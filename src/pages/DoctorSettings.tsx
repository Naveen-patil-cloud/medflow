import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { Clock, Calendar, Save, ShieldCheck, User, Stethoscope, Briefcase } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { WorkingHours } from '../types';

const DoctorSettings = () => {
  const { profile } = useAuth();
  const [formData, setFormData] = useState({
    displayName: profile?.displayName || '',
    photoURL: profile?.photoURL || '',
    specialization: profile?.specialization || '',
    yearsOfExperience: profile?.yearsOfExperience || 0,
    clinicName: profile?.clinicName || '',
    clinicAddress: profile?.clinicAddress || '',
    qualifications: profile?.qualifications?.join(', ') || '',
    certifications: profile?.certifications?.join(', ') || '',
  });
  const [workingHours, setWorkingHours] = useState<WorkingHours>(profile?.workingHours || {
    monday: { start: '09:00', end: '17:00', enabled: true },
    tuesday: { start: '09:00', end: '17:00', enabled: true },
    wednesday: { start: '09:00', end: '17:00', enabled: true },
    thursday: { start: '09:00', end: '17:00', enabled: true },
    friday: { start: '09:00', end: '17:00', enabled: true },
    saturday: { start: '10:00', end: '14:00', enabled: false },
    sunday: { start: '10:00', end: '14:00', enabled: false },
  });
  const [saving, setSaving] = useState(false);

  const handleToggleDay = (day: string) => {
    setWorkingHours({
      ...workingHours,
      [day]: { ...workingHours[day], enabled: !workingHours[day].enabled }
    });
  };

  const handleTimeChange = (day: string, type: 'start' | 'end', value: string) => {
    setWorkingHours({
      ...workingHours,
      [day]: { ...workingHours[day], [type]: value }
    });
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await supabase.from('users').update({
        ...formData,
        qualifications: formData.qualifications.split(',').map(q => q.trim()),
        certifications: formData.certifications.split(',').map(c => c.trim()),
        workingHours
      }).eq('uid', profile.uid);
      toast.success('Profile updated successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto pb-20">
      <div className="mb-10">
        <h2 className="text-3xl font-bold text-slate-900">Doctor Settings</h2>
        <p className="text-slate-500">Manage your professional profile and availability.</p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Profile Info */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
        >
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <User className="w-5 h-5 text-teal-600" />
            Professional Profile
          </h3>
          
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-6 items-center">
              <div className="w-24 h-24 bg-slate-100 rounded-3xl flex items-center justify-center overflow-hidden border-4 border-white shadow-lg">
                {formData.photoURL ? (
                  <img src={formData.photoURL} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-10 h-10 text-slate-400" />
                )}
              </div>
              <div className="flex-1 space-y-2 w-full">
                <label className="text-sm font-bold text-slate-500">Profile Photo URL</label>
                <input 
                  type="text" 
                  value={formData.photoURL}
                  onChange={(e) => setFormData({...formData, photoURL: e.target.value})}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Full Name</label>
                <input 
                  type="text" 
                  value={formData.displayName}
                  onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Specialization</label>
                <div className="relative">
                  <Stethoscope className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input 
                    type="text" 
                    value={formData.specialization}
                    onChange={(e) => setFormData({...formData, specialization: e.target.value})}
                    placeholder="e.g. Cardiologist"
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Years of Experience</label>
                <div className="relative">
                  <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input 
                    type="number" 
                    value={formData.yearsOfExperience}
                    onChange={(e) => setFormData({...formData, yearsOfExperience: parseInt(e.target.value) || 0})}
                    placeholder="e.g. 15"
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Clinic/Hospital Name</label>
                <input 
                  type="text" 
                  value={formData.clinicName}
                  onChange={(e) => setFormData({...formData, clinicName: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Clinic Address</label>
              <textarea 
                rows={2}
                value={formData.clinicAddress}
                onChange={(e) => setFormData({...formData, clinicAddress: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Qualifications (comma separated)</label>
                <input 
                  type="text" 
                  value={formData.qualifications}
                  onChange={(e) => setFormData({...formData, qualifications: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Certifications (comma separated)</label>
                <input 
                  type="text" 
                  value={formData.certifications}
                  onChange={(e) => setFormData({...formData, certifications: e.target.value})}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Availability */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
        >
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600" />
            Working Hours
          </h3>
          <div className="space-y-4">
            {(Object.entries(workingHours) as [string, any][]).map(([day, hours]) => (
              <div key={day} className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-50 rounded-2xl gap-4">
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  <button 
                    onClick={() => handleToggleDay(day)}
                    className={`w-12 h-6 rounded-full transition-all relative ${hours.enabled ? 'bg-teal-500' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${hours.enabled ? 'left-7' : 'left-1'}`}></div>
                  </button>
                  <span className="font-bold text-slate-900 capitalize w-24">{day}</span>
                </div>
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  <input 
                    type="time" 
                    value={hours.start}
                    disabled={!hours.enabled}
                    onChange={(e) => handleTimeChange(day, 'start', e.target.value)}
                    className="px-4 py-2 bg-white border border-slate-100 rounded-xl outline-none focus:border-teal-500 disabled:opacity-50"
                  />
                  <span className="text-slate-400">to</span>
                  <input 
                    type="time" 
                    value={hours.end}
                    disabled={!hours.enabled}
                    onChange={(e) => handleTimeChange(day, 'end', e.target.value)}
                    className="px-4 py-2 bg-white border border-slate-100 rounded-xl outline-none focus:border-teal-500 disabled:opacity-50"
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <button 
          onClick={handleSave}
          disabled={saving}
          className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-xl shadow-slate-200"
        >
          {saving ? 'Saving...' : 'Save Availability'}
          <Save className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default DoctorSettings;
