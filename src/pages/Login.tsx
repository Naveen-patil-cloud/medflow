import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { auth, googleProvider, signInWithPopup, db, doc, getDoc, setDoc, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, storage, ref, uploadBytes, getDownloadURL } from '../firebase';
import { motion, AnimatePresence } from 'framer-motion';
import { Stethoscope, Mail, Lock, ArrowRight, ShieldCheck, User, Heart, Briefcase, Building, MapPin, Activity, Phone, Camera, Calendar, Upload, Key } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { UserRole } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firebaseUtils';

const Login = () => {
  const [loading, setLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [tempUser, setTempUser] = useState<any>(null);
  const [role, setRole] = useState<UserRole>('patient');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Registration states
  const [formData, setFormData] = useState<any>({
    firstName: '',
    lastName: '',
    age: '',
    gender: '',
    dob: '',
    photoURL: '',
    phoneNumber: '',
    email: '',
    password: '',
    address: '',
    bloodGroup: '',
    emergencyContact: '',
    specialization: '',
    experience: '',
    licenseNumber: '',
    department: '',
    employeeId: '',
    accessLevel: ''
  });
  
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const roleParam = params.get('role') as UserRole;
    if (roleParam && ['patient', 'doctor', 'admin'].includes(roleParam)) {
      setRole(roleParam);
    }
  }, [location]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadPhoto = async (userId: string) => {
    if (!photoFile) return null;
    const storageRef = ref(storage, `profiles/${userId}`);
    await uploadBytes(storageRef, photoFile);
    return await getDownloadURL(storageRef);
  };

  const redirectBasedOnRole = (userRole: UserRole) => {
    if (userRole === 'doctor') navigate('/doctor-dashboard');
    else if (userRole === 'admin') navigate('/admin');
    else navigate('/dashboard');
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      const docRef = doc(db, 'users', user.uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        const profile = docSnap.data();
        toast.success('Successfully logged in!');
        redirectBasedOnRole(profile.role);
      } else {
        setTempUser(user);
        setShowRegistrationForm(true);
      }
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/network-request-failed') {
        toast.error('Network error. Please check your internet connection and try again.');
      } else {
        toast.error('Failed to sign in with Google. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      const user = result.user;
      const path = `users/${user.uid}`;
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const profile = docSnap.data();
          toast.success('Successfully logged in!');
          redirectBasedOnRole(profile.role);
        } else {
          toast.error('User profile not found.');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/operation-not-allowed') {
        toast.error('Email/Password login is not enabled in Firebase Console.');
      } else if (error.code === 'auth/invalid-credential') {
        toast.error('Invalid email or password. Note: Seeded demo users (like sarah.j@medflow.ai) must be registered first before they can be used for login.');
      } else if (error.code === 'auth/invalid-email') {
        toast.error('The email address is not valid. Please check for typos.');
      } else if (error.code === 'auth/network-request-failed') {
        toast.error('Network error. Please check your internet connection and try again.');
      } else {
        toast.error(error.message || 'Failed to login.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      toast.error('Please enter your email address first.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Password reset email sent! Check your inbox.');
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/invalid-email') {
        toast.error('The email address is not valid. Please check for typos.');
      } else if (error.code === 'auth/user-not-found') {
        toast.error('No user found with this email address.');
      } else if (error.code === 'auth/network-request-failed') {
        toast.error('Network error. Please check your internet connection and try again.');
      } else {
        toast.error(error.message || 'Failed to send reset email.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.password) return;
    
    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const result = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = result.user;
      
      let photoURL = formData.photoURL || `https://ui-avatars.com/api/?name=${formData.firstName}+${formData.lastName}&background=random`;
      
      if (photoFile) {
        const uploadedURL = await uploadPhoto(user.uid);
        if (uploadedURL) photoURL = uploadedURL;
      }
      
      // Final safety check to ensure photoURL is never undefined
      const finalPhotoURL = photoURL || `https://ui-avatars.com/api/?name=${formData.firstName}+${formData.lastName}&background=random`;

      const profileData: any = {
        uid: user.uid,
        email: user.email,
        displayName: `${formData.firstName} ${formData.lastName}`.trim() || user.email,
        firstName: formData.firstName || '',
        lastName: formData.lastName || '',
        role: role,
        photoURL: finalPhotoURL,
        phoneNumber: formData.phoneNumber || '',
        dob: formData.dob || '',
        age: parseInt(formData.age) || 0,
        gender: formData.gender || '',
        address: formData.address || '',
        createdAt: new Date().toISOString(),
        // Role specific
        ...(role === 'patient' ? {
          bloodGroup: formData.bloodGroup || '',
          emergencyContact: formData.emergencyContact || ''
        } : role === 'doctor' ? {
          specialization: formData.specialization || '',
          experience: parseInt(formData.experience) || 0,
          licenseNumber: formData.licenseNumber || ''
        } : {
          department: formData.department || '',
          employeeId: formData.employeeId || '',
          accessLevel: formData.accessLevel || ''
        })
      };
      
      // Remove any undefined fields just in case
      Object.keys(profileData).forEach(key => profileData[key] === undefined && delete profileData[key]);
      
      const path = `users/${user.uid}`;
      try {
        await setDoc(doc(db, 'users', user.uid), profileData);
        toast.success('Account created successfully!');
        redirectBasedOnRole(role);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use') {
        toast.error('This email is already registered. Please log in or use "Forgot Password" if you cannot access your account.');
      } else if (error.code === 'auth/operation-not-allowed') {
        toast.error('Email/Password login is not enabled in Firebase Console.');
      } else if (error.code === 'auth/invalid-email') {
        toast.error('The email address is not valid. Please check for typos.');
      } else if (error.code === 'auth/network-request-failed') {
        toast.error('Network error. Please check your internet connection and try again.');
      } else {
        console.error('Registration Error:', error);
        toast.error(error.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegistrationComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tempUser) return;
    
    setLoading(true);
    try {
      let photoURL = tempUser.photoURL || `https://ui-avatars.com/api/?name=${formData.firstName}+${formData.lastName}&background=random`;
      if (photoFile) {
        const uploadedURL = await uploadPhoto(tempUser.uid);
        if (uploadedURL) photoURL = uploadedURL;
      }

      const profileData: any = {
        uid: tempUser.uid,
        email: tempUser.email,
        displayName: tempUser.displayName || `${formData.firstName} ${formData.lastName}`.trim(),
        role: role,
        photoURL: photoURL || '',
        createdAt: new Date().toISOString(),
        ...formData
      };
      
      // Remove any undefined fields just in case
      Object.keys(profileData).forEach(key => profileData[key] === undefined && delete profileData[key]);
      
      const path = `users/${tempUser.uid}`;
      try {
        await setDoc(doc(db, 'users', tempUser.uid), profileData);
        toast.success('Registration complete!');
        redirectBasedOnRole(role);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    } catch (error: any) {
      console.error(error);
      if (error.code === 'auth/network-request-failed') {
        toast.error('Network error. Please check your internet connection and try again.');
      } else {
        toast.error('Failed to complete registration.');
      }
    } finally {
      setLoading(false);
    }
  };

  const renderRegistrationFields = () => {
    return (
      <div className="space-y-6">
        {/* Profile Photo Upload */}
        <div className="flex flex-col items-center gap-4 mb-6">
          <div 
            onClick={() => fileInputRef.current?.click()}
            className="w-24 h-24 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden cursor-pointer hover:border-teal-500 transition-all group"
          >
            {photoPreview ? (
              <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center text-slate-400 group-hover:text-teal-500">
                <Upload className="w-6 h-6" />
                <span className="text-[10px] font-bold">Upload</span>
              </div>
            )}
          </div>
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />
          <p className="text-xs text-slate-500">Click to upload profile photo</p>
        </div>

        {/* Basic Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500">First Name</label>
            <input 
              type="text" 
              required
              placeholder="John"
              value={formData.firstName || ''}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500">Last Name</label>
            <input 
              type="text" 
              required
              placeholder="Doe"
              value={formData.lastName || ''}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500">Age</label>
            <input 
              type="number" 
              required
              placeholder="25"
              value={formData.age || ''}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              onChange={(e) => setFormData({ ...formData, age: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500">Gender</label>
            <select 
              required
              value={formData.gender || ''}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
            >
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500">Date of Birth</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="date" 
                required
                value={formData.dob || ''}
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-500">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="tel" 
                required
                placeholder="+1 234 567 890"
                value={formData.phoneNumber || ''}
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-bold text-slate-500">Address</label>
          <div className="relative">
            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              required
              placeholder="123 Health St"
              value={formData.address || ''}
              className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>
        </div>

        {/* Auth Info (only if not Google) */}
        {!tempUser && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="email" 
                  required
                  placeholder="john@example.com"
                  value={formData.email || ''}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="password" 
                  required
                  placeholder="••••••••"
                  value={formData.password || ''}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {/* Role Specific Fields */}
        {role === 'patient' && (
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Blood Group</label>
                <input 
                  type="text" 
                  required
                  placeholder="O+"
                  value={formData.bloodGroup || ''}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Emergency Contact</label>
                <input 
                  type="tel" 
                  required
                  placeholder="+1 999 888 777"
                  value={formData.emergencyContact || ''}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {role === 'doctor' && (
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Specialization</label>
              <div className="relative">
                <Stethoscope className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="text" 
                  required
                  placeholder="Cardiologist"
                  value={formData.specialization || ''}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Experience (Years)</label>
                <input 
                  type="number" 
                  required
                  placeholder="10"
                  value={formData.experience || ''}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">License Number</label>
                <input 
                  type="text" 
                  required
                  placeholder="MD-12345"
                  value={formData.licenseNumber || ''}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}

        {role === 'admin' && (
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-500">Department</label>
              <div className="relative">
                <Building className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="text" 
                  required
                  placeholder="Operations"
                  value={formData.department || ''}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Employee ID</label>
                <input 
                  type="text" 
                  required
                  placeholder="EMP-9988"
                  value={formData.employeeId || ''}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-500">Access Level</label>
                <select 
                  required
                  value={formData.accessLevel || ''}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
                  onChange={(e) => setFormData({ ...formData, accessLevel: e.target.value })}
                >
                  <option value="">Select Level</option>
                  <option value="standard">Standard Admin</option>
                  <option value="senior">Senior Management</option>
                  <option value="super">Super Admin</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 py-20">
      <AnimatePresence mode="wait">
        {!showRegistrationForm ? (
          <motion.div 
            key="login-view"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200 p-10 border border-slate-100"
          >
            <div className="text-center mb-10">
              <div className={`inline-flex p-5 rounded-3xl mb-6 shadow-lg text-white ${
                role === 'doctor' ? 'bg-blue-600' : role === 'admin' ? 'bg-slate-900' : 'bg-teal-500'
              }`}>
                {role === 'doctor' ? <Stethoscope className="w-10 h-10" /> : 
                 role === 'admin' ? <ShieldCheck className="w-10 h-10" /> : 
                 <User className="w-10 h-10" />}
              </div>
              <h2 className="text-3xl font-bold text-slate-900 capitalize">
                {isRegistering ? `Create ${role} Account` : `${role} Login`}
              </h2>
              <p className="text-slate-500 mt-2">
                {isRegistering ? 'Fill in your details to get started' : `Sign in to access your ${role} dashboard`}
              </p>

              {/* Admin Role - Prominent Login/Register Toggle */}
              {role === 'admin' && !isRegistering && (
                <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-sm font-bold text-slate-700 mb-3">Choose an option:</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setIsRegistering(false)}
                      className="py-3 px-4 bg-slate-900 text-white rounded-xl font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2"
                    >
                      <Lock className="w-4 h-4" />
                      Login
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsRegistering(true)}
                      className="py-3 px-4 bg-teal-600 text-white rounded-xl font-bold text-sm hover:bg-teal-700 transition-all shadow-md flex items-center justify-center gap-2"
                    >
                      <User className="w-4 h-4" />
                      Create Account
                    </button>
                  </div>
                </div>
              )}
            </div>

            {isRegistering ? (
              <form onSubmit={handleEmailRegister} className="space-y-6">
                {renderRegistrationFields()}
                <button 
                  type="submit"
                  disabled={loading}
                  className={`w-full py-4 text-white rounded-2xl font-bold text-lg transition-all shadow-xl flex items-center justify-center gap-2 mt-6 ${
                    role === 'doctor' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' : 
                    role === 'admin' ? 'bg-slate-900 hover:bg-slate-800 shadow-slate-200' : 
                    'bg-teal-600 hover:bg-teal-700 shadow-teal-200'
                  }`}
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                  <ArrowRight className="w-5 h-5" />
                </button>
                <p className="text-center text-slate-500 text-sm">
                  Already have an account?{' '}
                  <button 
                    type="button"
                    onClick={() => setIsRegistering(false)}
                    className="text-teal-600 font-bold hover:underline"
                  >
                    Login here
                  </button>
                </p>
              </form>
            ) : (
              <div className="space-y-6">
                <button 
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-4 px-6 py-4 border-2 border-slate-100 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 hover:border-teal-200 transition-all disabled:opacity-50"
                >
                  <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6" />
                  <span>Continue with Google</span>
                </button>

                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-100"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-4 bg-white text-slate-400">Or use email</span>
                  </div>
                </div>

                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl mb-6">
                    <p className="text-sm text-amber-800 font-bold mb-2 flex items-center gap-2">
                      <Activity className="w-4 h-4" />
                      Testing the Platform?
                    </p>
                    <p className="text-xs text-amber-700 leading-relaxed mb-3">
                      The seeded doctors (e.g., <strong>sarah.j@medflow.ai</strong>) are for display only. To log in, you must first <strong>Register</strong> a new account.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button 
                        type="button"
                        onClick={() => {
                          setIsRegistering(true);
                          setFormData({
                            ...formData,
                            firstName: 'Sarah',
                            lastName: 'Johnson',
                            email: 'sarah.j@medflow.ai',
                            password: 'password123',
                            age: '35',
                            gender: 'female',
                            dob: '1991-01-01',
                            phoneNumber: '+1 555 0101',
                            address: '123 Medical Plaza, NY',
                            specialization: 'Cardiologist',
                            experience: '15',
                            licenseNumber: 'MD-12345'
                          });
                        }}
                        className="text-xs font-bold text-amber-700 underline hover:text-amber-900"
                      >
                        Quick Fill: Demo Doctor
                      </button>
                      <button 
                        type="button"
                        onClick={() => {
                          setIsRegistering(true);
                          setRole('admin');
                          setFormData({
                            ...formData,
                            firstName: 'Admin',
                            lastName: 'User',
                            email: 'admin@medflow.ai',
                            password: 'password123',
                            age: '40',
                            gender: 'male',
                            dob: '1986-01-01',
                            phoneNumber: '+1 555 0999',
                            address: 'HQ Building, Suite 100',
                            department: 'Operations',
                            employeeId: 'EMP-001',
                            accessLevel: 'super'
                          });
                        }}
                        className="text-xs font-bold text-amber-700 underline hover:text-amber-900"
                      >
                        Quick Fill: Demo Admin
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      type="email" 
                      required
                      placeholder="Email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:border-teal-500 focus:bg-white transition-all outline-none"
                    />
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      type="password" 
                      required
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl focus:border-teal-500 focus:bg-white transition-all outline-none"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button 
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-sm font-bold text-teal-600 hover:text-teal-700 transition-colors flex items-center gap-1"
                    >
                      <Key className="w-4 h-4" />
                      Forgot Password?
                    </button>
                  </div>
                  <button 
                    type="submit"
                    disabled={loading}
                    className={`w-full py-4 text-white rounded-2xl font-bold text-lg transition-all shadow-xl flex items-center justify-center gap-2 mt-6 ${
                      role === 'doctor' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' : 
                      role === 'admin' ? 'bg-slate-900 hover:bg-slate-800 shadow-slate-200' : 
                      'bg-teal-600 hover:bg-teal-700 shadow-teal-200'
                    }`}
                  >
                    {loading ? 'Signing In...' : 'Sign In'}
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </form>

                <p className="text-center text-slate-500 text-sm">
                  Don't have an account?{' '}
                  <button 
                    onClick={() => setIsRegistering(true)}
                    className="text-teal-600 font-bold hover:underline"
                  >
                    Create one here
                  </button>
                </p>
              </div>
            )}

            <div className="mt-10 pt-8 border-t border-slate-100 flex items-center gap-2 justify-center text-slate-400 text-sm">
              <ShieldCheck className="w-4 h-4" />
              <span>Secure, encrypted connection</span>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            key="google-registration"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-2xl w-full bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200 p-10 border border-slate-100"
          >
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-slate-900">Complete Registration</h2>
              <p className="text-slate-500 mt-2">Please provide your {role} details to finish setting up your account.</p>
            </div>

            <form onSubmit={handleRegistrationComplete} className="space-y-6">
              {renderRegistrationFields()}

              <button 
                type="submit"
                disabled={loading}
                className={`w-full py-4 text-white rounded-2xl font-bold text-lg transition-all shadow-xl flex items-center justify-center gap-2 mt-6 ${
                  role === 'doctor' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' : 
                  role === 'admin' ? 'bg-slate-900 hover:bg-slate-800 shadow-slate-200' : 
                  'bg-teal-600 hover:bg-teal-700 shadow-teal-200'
                }`}
              >
                {loading ? 'Completing...' : 'Finish Registration'}
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Login;
