import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { UserRole } from '../types';
import { motion } from 'framer-motion';
import { X, User, Mail, Phone, MapPin, Stethoscope, ShieldCheck, Heart, Building, Save } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Props {
  onClose: () => void;
  onCreated: () => void;
}

const AddUserModal: React.FC<Props> = ({ onClose, onCreated }) => {
  const [saving, setSaving] = useState(false);
  const [role, setRole] = useState<UserRole>('patient');
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    address: '',
    age: '',
    gender: '',
    dob: '',
    bloodGroup: '',
    emergencyContact: '',
    specialization: '',
    experience: '',
    licenseNumber: '',
    department: '',
    employeeId: '',
    accessLevel: 'standard',
  });

  const handleSave = async () => {
    if (!formData.firstName || !formData.lastName || !formData.email) {
      toast.error('Please fill in Name and Email fields.');
      return;
    }

    setSaving(true);
    try {
      const uid = `admin_created_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const displayName = `${formData.firstName} ${formData.lastName}`.trim();

      const profileData: any = {
        uid,
        email: formData.email,
        displayName,
        firstName: formData.firstName,
        lastName: formData.lastName,
        role,
        photoURL: `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=random&bold=true`,
        phoneNumber: formData.phoneNumber || '',
        address: formData.address || '',
        age: parseInt(formData.age) || 0,
        gender: formData.gender || '',
        dob: formData.dob || '',
        createdAt: new Date().toISOString(),
      };

      if (role === 'patient') {
        profileData.bloodGroup = formData.bloodGroup || '';
        profileData.emergencyContact = formData.emergencyContact || '';
        profileData.subscription = { type: 'free' };
        profileData.aiChecksCount = 0;
      } else if (role === 'doctor') {
        profileData.specialization = formData.specialization || '';
        profileData.yearsOfExperience = parseInt(formData.experience) || 0;
        profileData.licenseNumber = formData.licenseNumber || '';
        profileData.isVerified = false;
        profileData.verificationStatus = 'pending';
      } else if (role === 'admin') {
        profileData.department = formData.department || '';
        profileData.employeeId = formData.employeeId || '';
        profileData.accessLevel = formData.accessLevel || 'standard';
      }

      const { error } = await supabase.from('users').insert(profileData);
      toast.success(`${role.charAt(0).toUpperCase() + role.slice(1)} "${displayName}" created successfully!`);
      onCreated();
      onClose();
    } catch (error) {
      console.error(error);
      toast.error('Failed to create user.');
    } finally {
      setSaving(false);
    }
  };

  const ROLE_OPTIONS = [
    { value: 'patient', label: 'Patient', icon: Heart, color: 'bg-teal-50 text-teal-700 border-teal-200', active: 'bg-teal-600 text-white shadow-lg shadow-teal-200' },
    { value: 'doctor', label: 'Doctor', icon: Stethoscope, color: 'bg-blue-50 text-blue-700 border-blue-200', active: 'bg-blue-600 text-white shadow-lg shadow-blue-200' },
    { value: 'admin', label: 'Admin', icon: ShieldCheck, color: 'bg-indigo-50 text-indigo-700 border-indigo-200', active: 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' },
  ];

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-[2rem] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-[2rem] z-10">
          <div>
            <h3 className="text-2xl font-bold text-slate-900">Add New User</h3>
            <p className="text-sm text-slate-500 mt-1">Create a new user profile in the system</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-all">
            <X className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        <div className="p-8 space-y-6">
          {/* Role Selection */}
          <div>
            <label className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3 block">Select Role</label>
            <div className="grid grid-cols-3 gap-3">
              {ROLE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setRole(opt.value as UserRole)}
                  className={`py-3 px-4 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 border ${
                    role === opt.value ? opt.active : opt.color
                  }`}
                >
                  <opt.icon className="w-4 h-4" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">First Name *</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="John"
                  value={formData.firstName}
                  onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Last Name *</label>
              <input
                type="text"
                required
                placeholder="Doe"
                value={formData.lastName}
                onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Email *</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="john@medflow.ai"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Phone</label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="tel"
                  placeholder="+1 234 567 890"
                  value={formData.phoneNumber}
                  onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Age</label>
              <input
                type="number"
                placeholder="25"
                value={formData.age}
                onChange={e => setFormData({ ...formData, age: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Gender</label>
              <select
                value={formData.gender}
                onChange={e => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
              >
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Date of Birth</label>
              <input
                type="date"
                value={formData.dob}
                onChange={e => setFormData({ ...formData, dob: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500">Address</label>
            <div className="relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="123 Health St, City"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
              />
            </div>
          </div>

          {/* Role-Specific Fields */}
          {role === 'patient' && (
            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-bold text-teal-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Heart className="w-3.5 h-3.5" /> Patient Details
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Blood Group</label>
                  <input
                    type="text"
                    placeholder="O+"
                    value={formData.bloodGroup}
                    onChange={e => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Emergency Contact</label>
                  <input
                    type="tel"
                    placeholder="+1 999 888 777"
                    value={formData.emergencyContact}
                    onChange={e => setFormData({ ...formData, emergencyContact: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {role === 'doctor' && (
            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Stethoscope className="w-3.5 h-3.5" /> Doctor Details
              </p>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Specialization</label>
                  <input
                    type="text"
                    placeholder="Cardiologist"
                    value={formData.specialization}
                    onChange={e => setFormData({ ...formData, specialization: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-500">Experience (Years)</label>
                    <input
                      type="number"
                      placeholder="10"
                      value={formData.experience}
                      onChange={e => setFormData({ ...formData, experience: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-500">License Number</label>
                    <input
                      type="text"
                      placeholder="MD-12345"
                      value={formData.licenseNumber}
                      onChange={e => setFormData({ ...formData, licenseNumber: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-amber-50 border border-amber-100 rounded-2xl">
                <p className="text-xs text-amber-700 font-medium">
                  <strong>Note:</strong> New doctors will be created with <code className="bg-amber-100 px-1 py-0.5 rounded text-[11px]">verificationStatus: pending</code>. You can approve them from the Approvals tab.
                </p>
              </div>
            </div>
          )}

          {role === 'admin' && (
            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5" /> Admin Details
              </p>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Department</label>
                  <div className="relative">
                    <Building className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Operations"
                      value={formData.department}
                      onChange={e => setFormData({ ...formData, department: e.target.value })}
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-500">Employee ID</label>
                    <input
                      type="text"
                      placeholder="EMP-001"
                      value={formData.employeeId}
                      onChange={e => setFormData({ ...formData, employeeId: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-500">Access Level</label>
                    <select
                      value={formData.accessLevel}
                      onChange={e => setFormData({ ...formData, accessLevel: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all text-sm"
                    >
                      <option value="standard">Standard Admin</option>
                      <option value="senior">Senior Management</option>
                      <option value="super">Super Admin</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Submit */}
          <div className="flex gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={handleSave}
              disabled={saving || !formData.firstName || !formData.lastName || !formData.email}
              className="flex-1 py-4 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Creating User...' : 'Create User'}
            </button>
            <button
              onClick={onClose}
              className="px-8 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AddUserModal;
