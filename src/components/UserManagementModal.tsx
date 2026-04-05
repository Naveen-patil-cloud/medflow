import React, { useState } from 'react';
import { UserProfile } from '../types';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { X, User, Mail, Phone, MapPin, Calendar, Shield, Save, Trash2, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface Props {
  user: UserProfile;
  onClose: () => void;
  onUpdate: () => void;
}

const UserManagementModal: React.FC<Props> = ({ user, onClose, onUpdate }) => {
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ ...user });
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const { uid, ...updateData } = formData;
      await supabase.from('users').update(updateData as any).eq('uid', user.uid);
      toast.success('User updated successfully!');
      setEditing(false);
      onUpdate();
    } catch (error) {
      console.error(error);
      toast.error('Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await supabase.from('users').delete().eq('uid', user.uid);
      toast.success('User removed successfully');
      onClose();
      onUpdate();
    } catch (error) {
      console.error(error);
      toast.error('Failed to remove user');
    }
  };

  const handleToggleStatus = async () => {
    try {
      const newStatus = formData.isVerified ? false : true;
      await supabase.from('users').update({ isVerified: newStatus, verificationStatus: newStatus ? 'approved' : 'rejected' }).eq('uid', user.uid);
      setFormData({ ...formData, isVerified: newStatus });
      toast.success(newStatus ? 'User activated' : 'User deactivated');
      onUpdate();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-[2rem] max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-8 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-[2rem] z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center overflow-hidden">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="w-full h-full object-cover" />
              ) : (
                <User className="w-7 h-7 text-slate-400" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">{user.displayName}</h3>
              <span className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                user.role === 'admin' ? 'bg-indigo-100 text-indigo-700' :
                user.role === 'doctor' ? 'bg-teal-100 text-teal-700' : 'bg-blue-100 text-blue-700'
              }`}>{user.role}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-all">
            <X className="w-6 h-6 text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 space-y-6">
          {editing ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Display Name</label>
                  <input type="text" value={formData.displayName}
                    onChange={e => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Email</label>
                  <input type="email" value={formData.email} disabled
                    className="w-full px-4 py-3 bg-slate-100 border border-slate-100 rounded-2xl text-slate-500 cursor-not-allowed" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Phone</label>
                  <input type="tel" value={formData.phoneNumber || ''}
                    onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-500">Role</label>
                  <select value={formData.role}
                    onChange={e => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500">
                    <option value="patient">Patient</option>
                    <option value="doctor">Doctor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Address</label>
                <input type="text" value={formData.address || ''}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500" />
              </div>
              {formData.role === 'doctor' && (
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-500">Specialization</label>
                    <input type="text" value={formData.specialization || ''}
                      onChange={e => setFormData({ ...formData, specialization: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-500">License Number</label>
                    <input type="text" value={formData.licenseNumber || ''}
                      onChange={e => setFormData({ ...formData, licenseNumber: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500" />
                  </div>
                </div>
              )}
              <div className="flex gap-3 pt-4">
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-teal-200">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button onClick={() => { setEditing(false); setFormData({ ...user }); }}
                  className="px-6 py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all">
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: Mail, label: 'Email', value: user.email },
                  { icon: Phone, label: 'Phone', value: user.phoneNumber || 'Not provided' },
                  { icon: MapPin, label: 'Address', value: user.address || 'Not provided' },
                  { icon: Calendar, label: 'Joined', value: new Date(user.createdAt).toLocaleDateString() },
                  ...(user.role === 'doctor' ? [
                    { icon: Shield, label: 'Specialization', value: user.specialization || 'N/A' },
                    { icon: Shield, label: 'License', value: user.licenseNumber || 'N/A' },
                    { icon: Shield, label: 'Verified', value: user.isVerified ? 'Yes' : 'No' },
                  ] : []),
                  ...(user.role === 'patient' ? [
                    { icon: Shield, label: 'Blood Group', value: user.bloodGroup || 'N/A' },
                    { icon: Shield, label: 'Gender', value: user.gender || 'N/A' },
                  ] : []),
                ].map((item, i) => (
                  <div key={i} className="p-4 bg-slate-50 rounded-2xl">
                    <div className="flex items-center gap-2 mb-1">
                      <item.icon className="w-4 h-4 text-slate-400" />
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{item.label}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100">
                <button onClick={() => setEditing(true)}
                  className="flex-1 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-200">
                  Edit User
                </button>
                {user.role === 'doctor' && (
                  <button onClick={handleToggleStatus}
                    className={`px-6 py-3 rounded-2xl font-bold transition-all ${
                      user.isVerified ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' : 'bg-teal-100 text-teal-700 hover:bg-teal-200'
                    }`}>
                    {user.isVerified ? 'Deactivate' : 'Activate'}
                  </button>
                )}
                <button onClick={() => setShowDeleteConfirm(true)}
                  className="px-6 py-3 bg-rose-50 text-rose-600 rounded-2xl font-bold hover:bg-rose-100 transition-all">
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Delete Confirmation */}
        {showDeleteConfirm && (
          <div className="p-8 border-t border-slate-100 bg-rose-50">
            <div className="flex items-start gap-3 mb-4">
              <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-rose-900">Are you sure you want to remove this user?</p>
                <p className="text-sm text-rose-700 mt-1">This action cannot be undone. The user will lose access to their account and all associated data.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={handleDelete}
                className="flex-1 py-3 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 transition-all">
                Yes, Remove User
              </button>
              <button onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 bg-white text-slate-600 rounded-2xl font-bold hover:bg-slate-100 transition-all border border-slate-200">
                Cancel
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default UserManagementModal;
