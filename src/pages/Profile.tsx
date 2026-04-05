import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { User, Mail, Phone, MapPin, Activity, ShieldCheck, Plus, Trash2, Save, Users } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { MedicalRecord, FamilyMember } from '../types';

const Profile = () => {
  const { profile } = useAuth();
  const [medicalHistory, setMedicalHistory] = useState<MedicalRecord[]>(profile?.medicalHistory || []);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>(profile?.familyMembers || []);
  const [newRecord, setNewRecord] = useState({ condition: '', date: '', doctorName: '', notes: '' });
  const [newFamilyMember, setNewFamilyMember] = useState({ name: '', relation: '', age: 0 });
  const [saving, setSaving] = useState(false);

  const handleAddRecord = () => {
    if (!newRecord.condition || !newRecord.date) return;
    const record: MedicalRecord = {
      id: Math.random().toString(36).substr(2, 9),
      ...newRecord
    };
    setMedicalHistory([...medicalHistory, record]);
    setNewRecord({ condition: '', date: '', doctorName: '', notes: '' });
  };

  const handleAddFamilyMember = () => {
    if (!newFamilyMember.name || !newFamilyMember.relation) return;
    if (familyMembers.length >= 4) {
      toast.error('Premium plan allows up to 4 family members.');
      return;
    }
    const member: FamilyMember = {
      id: Math.random().toString(36).substr(2, 9),
      ...newFamilyMember
    };
    setFamilyMembers([...familyMembers, member]);
    setNewFamilyMember({ name: '', relation: '', age: 0 });
  };

  const handleRemoveFamilyMember = (id: string) => {
    setFamilyMembers(familyMembers.filter(m => m.id !== id));
  };

  const handleRemoveRecord = (id: string) => {
    setMedicalHistory(medicalHistory.filter(r => r.id !== id));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    
    const form = e.currentTarget as HTMLFormElement;
    const formData = new FormData(form);
    
    try {
      await supabase.from('users').update({
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        displayName: `${formData.get('firstName')} ${formData.get('lastName')}`.trim(),
        phoneNumber: formData.get('phoneNumber'),
        dob: formData.get('dob'),
        gender: formData.get('gender'),
        bloodGroup: formData.get('bloodGroup'),
        emergencyContact: formData.get('emergencyContact'),
        address: formData.get('address'),
        medicalHistory,
        familyMembers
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
        <h2 className="text-3xl font-bold text-slate-900">Your Health Profile</h2>
        <p className="text-slate-500">Manage your personal information and medical history.</p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-8">
        {/* Basic Info */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
        >
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <User className="w-5 h-5 text-teal-600" />
            Basic Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">First Name</label>
              <input 
                name="firstName"
                type="text" 
                defaultValue={profile?.firstName}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Last Name</label>
              <input 
                name="lastName"
                type="text" 
                defaultValue={profile?.lastName}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Email Address</label>
              <input 
                type="email" 
                defaultValue={profile?.email}
                disabled
                className="w-full px-4 py-3 bg-slate-100 border border-slate-100 rounded-2xl outline-none text-slate-500"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Phone Number</label>
              <input 
                name="phoneNumber"
                type="tel" 
                defaultValue={profile?.phoneNumber}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Date of Birth</label>
              <input 
                name="dob"
                type="date" 
                defaultValue={profile?.dob}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Gender</label>
              <select 
                name="gender"
                defaultValue={profile?.gender}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Blood Group</label>
              <input 
                name="bloodGroup"
                type="text" 
                defaultValue={profile?.bloodGroup}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Emergency Contact</label>
              <input 
                name="emergencyContact"
                type="tel" 
                defaultValue={profile?.emergencyContact}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
          </div>
          <div className="mt-6 space-y-2">
            <label className="text-sm font-bold text-slate-500">Address</label>
            <textarea 
              name="address"
              defaultValue={profile?.address}
              rows={3}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
            />
          </div>
        </motion.div>
        
        {/* Family Management (Premium Only) */}
        {profile?.subscription?.type === 'premium' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
          >
            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-600" />
              Family Management
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {familyMembers.map((member) => (
                <div key={member.id} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between group border border-slate-100">
                  <div>
                    <h4 className="font-bold text-slate-900">{member.name}</h4>
                    <p className="text-xs text-slate-500">{member.relation} • {member.age} years</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => handleRemoveFamilyMember(member.id)}
                    className="p-2 text-rose-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {familyMembers.length === 0 && (
                <p className="col-span-full text-slate-400 text-center py-4 italic">No family members added yet.</p>
              )}
            </div>

            <div className="p-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
              <h4 className="font-bold text-slate-900 mb-4">Add Family Member</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input 
                  type="text" 
                  placeholder="Full Name"
                  value={newFamilyMember.name}
                  onChange={(e) => setNewFamilyMember({...newFamilyMember, name: e.target.value})}
                  className="px-4 py-2 bg-white border border-slate-100 rounded-xl outline-none focus:border-teal-500"
                />
                <select 
                  value={newFamilyMember.relation}
                  onChange={(e) => setNewFamilyMember({...newFamilyMember, relation: e.target.value})}
                  className="px-4 py-2 bg-white border border-slate-100 rounded-xl outline-none focus:border-teal-500"
                >
                  <option value="">Select Relation</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Child">Child</option>
                  <option value="Parent">Parent</option>
                  <option value="Sibling">Sibling</option>
                </select>
                <div className="flex gap-2">
                  <input 
                    type="number" 
                    placeholder="Age"
                    value={newFamilyMember.age || ''}
                    onChange={(e) => setNewFamilyMember({...newFamilyMember, age: parseInt(e.target.value) || 0})}
                    className="w-20 px-4 py-2 bg-white border border-slate-100 rounded-xl outline-none focus:border-teal-500"
                  />
                  <button 
                    type="button"
                    onClick={handleAddFamilyMember}
                    className="flex-1 px-4 py-2 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Medical History */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
        >
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Activity className="w-5 h-5 text-teal-600" />
            Medical History
          </h3>
          
          <div className="space-y-4 mb-8">
            {medicalHistory.map((record) => (
              <div key={record.id} className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between group">
                <div>
                  <h4 className="font-bold text-slate-900">{record.condition}</h4>
                  <p className="text-xs text-slate-500">{record.date} • Dr. {record.doctorName}</p>
                </div>
                <button 
                  type="button"
                  onClick={() => handleRemoveRecord(record.id)}
                  className="p-2 text-rose-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="p-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
            <h4 className="font-bold text-slate-900 mb-4">Add New Record</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input 
                type="text" 
                placeholder="Condition (e.g. Asthma)"
                value={newRecord.condition}
                onChange={(e) => setNewRecord({...newRecord, condition: e.target.value})}
                className="px-4 py-2 bg-white border border-slate-100 rounded-xl outline-none focus:border-teal-500"
              />
              <input 
                type="date" 
                value={newRecord.date}
                onChange={(e) => setNewRecord({...newRecord, date: e.target.value})}
                className="px-4 py-2 bg-white border border-slate-100 rounded-xl outline-none focus:border-teal-500"
              />
              <input 
                type="text" 
                placeholder="Doctor Name"
                value={newRecord.doctorName}
                onChange={(e) => setNewRecord({...newRecord, doctorName: e.target.value})}
                className="px-4 py-2 bg-white border border-slate-100 rounded-xl outline-none focus:border-teal-500"
              />
              <button 
                type="button"
                onClick={handleAddRecord}
                className="px-4 py-2 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Record
              </button>
            </div>
          </div>
        </motion.div>

        <button 
          type="submit"
          disabled={saving}
          className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold text-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-xl shadow-slate-200"
        >
          {saving ? 'Saving...' : 'Save Changes'}
          <Save className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

export default Profile;
