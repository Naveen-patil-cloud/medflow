import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db, doc, getDoc, addDoc, collection, query, where, onSnapshot } from '../firebase';
import { UserProfile, Appointment, Review } from '../types';
import { motion } from 'framer-motion';
import { Calendar as CalendarIcon, Clock, ChevronLeft, ShieldCheck, Star, MapPin, User, CheckCircle2, AlertCircle } from 'lucide-react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { format, addDays, isBefore, startOfToday, getDay, parse, addMinutes } from 'date-fns';
import { toast } from 'react-hot-toast';
import { handleFirestoreError, OperationType } from '../lib/firebaseUtils';

const Booking = () => {
  const { doctorId } = useParams();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState<UserProfile | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isHomeVisit, setIsHomeVisit] = useState(false);
  const [availability, setAvailability] = useState<any>(null);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);

  useEffect(() => {
    const fetchDoctorData = async () => {
      if (!doctorId) return;
      const docSnap = await getDoc(doc(db, 'users', doctorId));
      if (docSnap.exists()) {
        setDoctor(docSnap.data() as UserProfile);
      }

      const availabilitySnap = await getDoc(doc(db, 'availability', doctorId));
      if (availabilitySnap.exists()) {
        setAvailability(availabilitySnap.data());
      }

      const reviewsQuery = query(collection(db, 'reviews'), where('doctorId', '==', doctorId));
      const unsubscribeReviews = onSnapshot(reviewsQuery, (snapshot) => {
        setReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review)));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'reviews');
      });

      setLoading(false);
      return () => unsubscribeReviews();
    };
    fetchDoctorData();
  }, [doctorId]);

  useEffect(() => {
    if (!doctorId || !selectedDate) return;

    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const q = query(
      collection(db, 'appointments'),
      where('doctorId', '==', doctorId),
      where('date', '==', dateStr),
      where('status', 'in', ['pending', 'confirmed'])
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setBookedSlots(snapshot.docs.map(doc => doc.data().startTime));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'appointments');
    });

    return () => unsubscribe();
  }, [doctorId, selectedDate]);

  const generateSlots = () => {
    if (!availability) {
      return ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM"];
    }

    const dayIndex = getDay(selectedDate).toString();
    const daySchedule = availability.weeklySchedule[dayIndex];

    if (!daySchedule || !daySchedule.enabled) return [];

    const slots: string[] = [];
    daySchedule.slots.forEach((session: any) => {
      let current = parse(session.start, 'HH:mm', selectedDate);
      const end = parse(session.end, 'HH:mm', selectedDate);

      while (isBefore(current, end)) {
        slots.push(format(current, 'hh:mm a'));
        current = addMinutes(current, 30);
      }
    });

    return slots;
  };

  const availableSlots = generateSlots();
  const isBlocked = availability?.blockedDates?.includes(format(selectedDate, 'yyyy-MM-dd'));

  const handleBooking = async () => {
    if (!profile || !doctor || !selectedSlot) return;
    setBooking(true);
    try {
      const appointment: Appointment = {
        patientId: profile.uid,
        doctorId: doctor.uid,
        patientName: profile.displayName,
        doctorName: doctor.displayName,
        date: format(selectedDate, 'yyyy-MM-dd'),
        startTime: selectedSlot,
        endTime: '', 
        status: 'pending',
        isPriority: profile.subscription?.type === 'pro' || profile.subscription?.type === 'premium',
        isHomeVisit: isHomeVisit,
        createdAt: new Date().toISOString(),
      };

      await addDoc(collection(db, 'appointments'), appointment);
      setSuccess(true);
      toast.success('Appointment booked successfully!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to book appointment.');
    } finally {
      setBooking(false);
    }
  };

  if (loading) return <div className="pt-24 text-center">Loading doctor profile...</div>;
  if (!doctor) return <div className="pt-24 text-center">Doctor not found.</div>;

  if (success) {
    return (
      <div className="pt-24 px-4 flex items-center justify-center min-h-[80vh]">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="max-w-md w-full bg-white p-10 rounded-3xl shadow-2xl text-center border border-slate-100"
        >
          <div className="w-20 h-20 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-12 h-12 text-teal-600" />
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Booking Confirmed!</h2>
          <p className="text-slate-500 mb-8">Your appointment with Dr. {doctor.displayName} has been scheduled for {format(selectedDate, 'MMMM do')} at {selectedSlot}.</p>
          <button 
            onClick={() => navigate('/dashboard')}
            className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all"
          >
            Go to Dashboard
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-20">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-slate-500 hover:text-teal-600 font-medium mb-8 transition-colors"
      >
        <ChevronLeft className="w-5 h-5" />
        Back to Search
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Doctor Info */}
        <div className="lg:col-span-1 space-y-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
          >
            <div className="w-32 h-32 bg-slate-100 rounded-3xl overflow-hidden mx-auto mb-6">
              {doctor.photoURL ? (
                <img src={doctor.photoURL} alt={doctor.displayName} className="w-full h-full object-cover" />
              ) : (
                <User className="w-16 h-16 text-slate-300 m-8" />
              )}
            </div>
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-slate-900">Dr. {doctor.displayName}</h2>
              <p className="text-teal-600 font-bold">{doctor.specialization || 'General Practitioner'}</p>
              <div className="flex items-center justify-center gap-4 mt-4 text-slate-500">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span className="font-bold text-slate-700">4.9</span>
                </div>
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  <span>Downtown Clinic</span>
                </div>
              </div>
            </div>
            <div className="space-y-4 pt-6 border-t border-slate-100">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Consultation Fee</span>
                <span className="font-bold text-slate-900">$120.00</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Experience</span>
                <span className="font-bold text-slate-900">{doctor.experience || 10}+ Years</span>
              </div>
            </div>
          </motion.div>

          {/* Reviews Section */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
          >
            <h3 className="text-xl font-bold text-slate-900 mb-6">Patient Reviews</h3>
            <div className="space-y-6">
              {reviews.length > 0 ? reviews.map((review, i) => (
                <div key={i} className="border-b border-slate-50 pb-4 last:border-0">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-900">{review.patientName}</span>
                    <div className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <span className="text-xs font-bold">{review.rating}</span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-500 italic">"{review.comment}"</p>
                </div>
              )) : (
                <p className="text-slate-400 text-center text-sm">No reviews yet</p>
              )}
            </div>
          </motion.div>
        </div>

        {/* Calendar & Slots */}
        <div className="lg:col-span-2 space-y-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
          >
            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-teal-600" />
              Select Date
            </h3>
            <div className="booking-calendar">
              <Calendar 
                onChange={(val) => {
                  setSelectedDate(val as Date);
                  setSelectedSlot(null);
                }} 
                value={selectedDate}
                minDate={new Date()}
                tileDisabled={({date}) => {
                  if (availability?.blockedDates?.includes(format(date, 'yyyy-MM-dd'))) return true;
                  const dayIdx = getDay(date).toString();
                  return !availability?.weeklySchedule[dayIdx]?.enabled;
                }}
                className="w-full border-none rounded-2xl"
              />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white p-8 rounded-3xl shadow-xl border border-slate-100"
          >
            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-600" />
              Available Slots
            </h3>
            
            {isBlocked ? (
              <div className="p-10 bg-rose-50 rounded-3xl border border-rose-100 text-center">
                <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-4" />
                <p className="text-rose-900 font-bold">Doctor is unavailable on this date</p>
                <p className="text-rose-600 text-sm mt-1">Please select another date from the calendar.</p>
              </div>
            ) : availableSlots.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {availableSlots.map((slot) => {
                  const isBooked = bookedSlots.includes(slot);
                  return (
                    <button 
                      key={slot}
                      disabled={isBooked}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-4 rounded-2xl font-bold transition-all border-2 ${
                        selectedSlot === slot 
                        ? 'bg-teal-600 text-white border-teal-600 shadow-lg shadow-teal-200' 
                        : isBooked
                        ? 'bg-slate-100 text-slate-300 border-transparent cursor-not-allowed'
                        : 'bg-slate-50 text-slate-600 border-transparent hover:border-teal-200'
                      }`}
                    >
                      {slot}
                      {isBooked && <span className="block text-[10px] uppercase mt-1">Booked</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-10 bg-slate-50 rounded-3xl border border-slate-100 text-center">
                <Clock className="w-10 h-10 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 font-bold">No slots available for this day</p>
              </div>
            )}
            
            {profile?.subscription?.type === 'premium' && !isBlocked && availableSlots.length > 0 && (
              <div className="mt-8 p-6 bg-teal-50 rounded-3xl border border-teal-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white rounded-2xl text-teal-600 shadow-sm">
                    <MapPin className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">Request Home Visit</h4>
                    <p className="text-sm text-slate-500">Premium benefit: Doctor comes to your location.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsHomeVisit(!isHomeVisit)}
                  className={`w-14 h-8 rounded-full transition-all relative ${isHomeVisit ? 'bg-teal-600' : 'bg-slate-200'}`}
                >
                  <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${isHomeVisit ? 'left-7' : 'left-1'}`} />
                </button>
              </div>
            )}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-slate-900 p-8 rounded-3xl shadow-xl text-white flex flex-col sm:flex-row items-center justify-between gap-6"
          >
            <div>
              <p className="text-slate-400 font-medium">Selected Appointment</p>
              <h4 className="text-xl font-bold">{format(selectedDate, 'EEEE, MMMM do')} at {selectedSlot || '---'}</h4>
            </div>
            <button 
              onClick={handleBooking}
              disabled={!selectedSlot || booking}
              className="px-12 py-4 bg-teal-500 text-white rounded-2xl font-bold hover:bg-teal-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg shadow-teal-500/20"
            >
              {booking ? 'Booking...' : 'Confirm Booking'}
              <CheckCircle2 className="w-5 h-5" />
            </button>
          </motion.div>

          <div className="flex items-center gap-2 justify-center text-slate-400 text-sm">
            <ShieldCheck className="w-4 h-4" />
            <span>Your data is protected with end-to-end encryption</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Booking;
