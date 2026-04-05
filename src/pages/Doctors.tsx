import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { UserProfile } from '../types';
import { motion } from 'framer-motion';
import { Search, MapPin, Star, Award, Clock, ChevronRight, Stethoscope, Briefcase, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

const Doctors = () => {
  const [doctors, setDoctors] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('All');

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'doctor')
        .eq('isVerified', true);
      if (data) setDoctors(data as UserProfile[]);
      setLoading(false);
    };
    fetchDoctors();

    const channel = supabase.channel('doctors-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, () => {
        fetchDoctors();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const specializations = ['All', ...new Set(doctors.map(d => d.specialization).filter(Boolean) as string[])];

  const filteredDoctors = doctors.filter(doctor => {
    const matchesSearch = doctor.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doctor.specialization?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSpec = selectedSpecialization === 'All' || doctor.specialization === selectedSpecialization;
    return matchesSearch && matchesSpec;
  });

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
        <div>
          <h2 className="text-4xl font-bold text-slate-900">Find Your Specialist</h2>
          <p className="text-slate-500 mt-2">Book appointments with verified medical professionals.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative flex-1 sm:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by name or specialty..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl outline-none focus:border-teal-500 shadow-sm transition-all"
            />
          </div>
          <select 
            value={selectedSpecialization}
            onChange={(e) => setSelectedSpecialization(e.target.value)}
            className="px-4 py-3 bg-white border border-slate-200 rounded-2xl outline-none focus:border-teal-500 shadow-sm transition-all font-bold text-slate-700"
          >
            {specializations.map(spec => (
              <option key={spec} value={spec}>{spec}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredDoctors.map((doctor, i) => (
          <motion.div 
            key={doctor.uid}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden hover:shadow-2xl hover:shadow-slate-200 transition-all group"
          >
            <div className="p-8">
              <div className="flex items-start gap-6 mb-6">
                <div className="w-24 h-24 bg-slate-100 rounded-3xl overflow-hidden border-4 border-white shadow-lg flex-shrink-0">
                  {doctor.photoURL ? (
                    <img src={doctor.photoURL} alt={doctor.displayName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-teal-50">
                      <Stethoscope className="w-10 h-10 text-teal-600" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-xl font-bold text-slate-900 leading-tight">Dr. {doctor.displayName}</h3>
                    <Award className="w-5 h-5 text-teal-600 fill-teal-600/10" />
                  </div>
                  <p className="text-teal-600 font-bold text-sm uppercase tracking-wider">{doctor.specialization}</p>
                  <div className="flex items-center gap-1 mt-2 text-amber-500">
                    <Star className="w-4 h-4 fill-amber-500" />
                    <span className="font-bold text-sm">4.9</span>
                    <span className="text-slate-400 text-xs font-medium ml-1">(120+ reviews)</span>
                  </div>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-center gap-3 text-slate-600">
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium">{doctor.yearsOfExperience}+ Years Experience</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium truncate">{doctor.clinicName || 'Private Practice'}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <div className="p-2 bg-slate-50 rounded-lg">
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium truncate">{doctor.qualifications?.[0] || 'Medical Professional'}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link 
                  to={`/booking/${doctor.uid}`}
                  className="flex-1 py-4 bg-teal-600 text-white rounded-2xl font-bold text-center hover:bg-teal-700 transition-all shadow-lg shadow-teal-200"
                >
                  Book Appointment
                </Link>
                <button className="p-4 bg-slate-50 text-slate-400 rounded-2xl hover:bg-slate-100 hover:text-slate-600 transition-all">
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
        {filteredDoctors.length === 0 && !loading && (
          <div className="col-span-full py-20 text-center">
            <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Search className="w-10 h-10 text-slate-300" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">No doctors found</h3>
            <p className="text-slate-500">Try adjusting your search or filters.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Doctors;
