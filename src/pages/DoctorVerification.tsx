import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { motion } from 'framer-motion';
import { ShieldCheck, Upload, FileText, CheckCircle, AlertCircle, Clock, PartyPopper } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

const DoctorVerification = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    specialization: profile?.specialization || '',
    yearsOfExperience: profile?.yearsOfExperience || 0,
    licenseNumber: profile?.licenseNumber || '',
    clinicName: profile?.clinicName || '',
    clinicAddress: profile?.clinicAddress || '',
    qualifications: profile?.qualifications?.join(', ') || '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [liveStatus, setLiveStatus] = useState(profile?.verificationStatus || '');

  // ── REAL-TIME LISTENER for verification status changes ──
  useEffect(() => {
    if (!profile) return;

    const channel = supabase.channel(`verification-${profile.uid}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'users', filter: `uid=eq.${profile.uid}` }, (payload) => {
        const newStatus = (payload.new as any).verificationStatus;
        
        if (liveStatus === 'pending' && newStatus === 'approved') {
          toast.success('🎉 Your profile has been verified! Redirecting to dashboard...', { duration: 5000 });
          setTimeout(() => navigate('/doctor-dashboard'), 3000);
        } else if (liveStatus === 'pending' && newStatus === 'rejected') {
          toast.error('Your verification was rejected. Please review and re-submit.', { duration: 5000 });
        }

        setLiveStatus(newStatus);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [profile, liveStatus, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (!file && !profile.verificationDocumentURL) {
      toast.error('Please upload a verification document');
      return;
    }

    setLoading(true);
    try {
      let documentURL = profile.verificationDocumentURL || '';
      
      if (file) {
        documentURL = `https://example.com/docs/${file.name}`;
      }

      await supabase.from('users').update({
        ...formData,
        qualifications: formData.qualifications.split(',').map(q => q.trim()),
        verificationStatus: 'pending',
        verificationDocumentURL: documentURL,
        isVerified: false,
        rejectionReason: ''
      }).eq('uid', profile.uid);

      toast.success('Verification request submitted successfully!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to submit verification request');
    } finally {
      setLoading(false);
    }
  };

  if (liveStatus === 'pending') {
    return (
      <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto pb-20">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-12 rounded-[2.5rem] shadow-xl border border-slate-100 text-center"
        >
          <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Clock className="w-10 h-10 text-amber-500" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Verification Pending</h2>
          <p className="text-slate-500 max-w-md mx-auto mb-8">
            Your professional credentials are being reviewed by our medical board. This usually takes 24-48 hours.
          </p>

          {/* Live Status Indicator */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 rounded-full mb-8">
            <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
            <span className="text-sm font-bold text-amber-700">Waiting for admin review...</span>
          </div>

          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 text-left max-w-lg mx-auto">
            <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              What happens next?
            </h4>
            <ul className="text-sm text-slate-600 space-y-2">
              <li>• Our team verifies your medical license and certifications.</li>
              <li>• You'll receive a notification once your profile is approved.</li>
              <li>• Once verified, you'll gain full access to the doctor dashboard.</li>
              <li className="text-teal-600 font-bold">• This page will auto-update when the admin responds!</li>
            </ul>
          </div>
          <button 
            onClick={() => navigate('/')}
            className="mt-10 px-8 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
          >
            Back to Home
          </button>
        </motion.div>
      </div>
    );
  }

  if (profile?.isVerified) {
    return (
      <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto pb-20">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-12 rounded-[2.5rem] shadow-xl border border-slate-100 text-center"
        >
          <div className="w-20 h-20 bg-teal-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-teal-600" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-4">You are Verified!</h2>
          <p className="text-slate-500 max-w-md mx-auto mb-8">
            Your profile has been approved. You have full access to all professional features.
          </p>
          <button 
            onClick={() => navigate('/doctor-dashboard')}
            className="px-8 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-200"
          >
            Go to Dashboard
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto pb-20">
      <div className="mb-10">
        <h2 className="text-3xl font-bold text-slate-900">Professional Verification</h2>
        <p className="text-slate-500">Please provide your medical credentials to access the platform.</p>
      </div>

      {/* Rejection alert with re-submit option */}
      {liveStatus === 'rejected' && profile?.rejectionReason && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 p-6 bg-rose-50 rounded-3xl border border-rose-200 flex items-start gap-4"
        >
          <AlertCircle className="w-6 h-6 text-rose-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-bold text-rose-900 text-lg">Previous Verification Rejected</h4>
            <p className="text-sm text-rose-700 mt-1">{profile.rejectionReason}</p>
            <p className="text-sm text-rose-600 mt-3 font-bold">Please update your details and re-submit below.</p>
          </div>
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
        >
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <FileText className="w-5 h-5 text-teal-600" />
            Medical Credentials
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Specialization</label>
              <input 
                required
                type="text" 
                placeholder="e.g. Cardiologist"
                value={formData.specialization}
                onChange={(e) => setFormData({...formData, specialization: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Years of Experience</label>
              <input 
                required
                type="number" 
                value={formData.yearsOfExperience}
                onChange={(e) => setFormData({...formData, yearsOfExperience: parseInt(e.target.value) || 0})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Medical License Number</label>
              <input 
                required
                type="text" 
                value={formData.licenseNumber}
                onChange={(e) => setFormData({...formData, licenseNumber: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Clinic/Hospital Name</label>
              <input 
                required
                type="text" 
                value={formData.clinicName}
                onChange={(e) => setFormData({...formData, clinicName: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
            </div>
          </div>
          
          <div className="mt-6 space-y-2">
            <label className="text-sm font-bold text-slate-500">Clinic Address</label>
            <textarea 
              required
              rows={2}
              value={formData.clinicAddress}
              onChange={(e) => setFormData({...formData, clinicAddress: e.target.value})}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
            />
          </div>

          <div className="mt-6 space-y-2">
            <label className="text-sm font-bold text-slate-500">Qualifications (comma separated)</label>
            <input 
              required
              type="text" 
              placeholder="e.g. MBBS, MD Cardiology"
              value={formData.qualifications}
              onChange={(e) => setFormData({...formData, qualifications: e.target.value})}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
            />
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
        >
          <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Upload className="w-5 h-5 text-teal-600" />
            Document Upload
          </h3>
          
          <div className="p-10 border-2 border-dashed border-slate-200 rounded-[2rem] text-center hover:border-teal-400 transition-all cursor-pointer bg-slate-50 group relative">
            <input 
              type="file" 
              className="absolute inset-0 opacity-0 cursor-pointer"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              accept=".pdf,.jpg,.jpeg,.png"
            />
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm mb-4 group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8 text-teal-600" />
              </div>
              <p className="text-slate-900 font-bold">{file ? file.name : 'Upload Medical License / ID Proof'}</p>
              <p className="text-slate-500 text-sm mt-1">PDF, JPG or PNG (Max 5MB)</p>
            </div>
          </div>
        </motion.div>

        <button 
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold text-lg hover:bg-teal-700 transition-all flex items-center justify-center gap-2 shadow-xl shadow-teal-200"
        >
          {loading ? 'Submitting...' : (liveStatus === 'rejected' ? 'Re-submit for Verification' : 'Submit for Verification')}
          <ShieldCheck className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};

export default DoctorVerification;
