import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar as CalendarIcon, Clock, Plus, Trash2, Save, AlertCircle, CheckCircle, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';

interface TimeSlot {
  start: string;
  end: string;
  type: 'morning' | 'evening' | 'custom';
}

interface DaySchedule {
  enabled: boolean;
  slots: TimeSlot[];
}

interface WeeklySchedule {
  [key: string]: DaySchedule;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DoctorAvailabilityManager = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule>({});
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [newBlockedDate, setNewBlockedDate] = useState('');

  useEffect(() => {
    if (!profile) return;

    const fetchAvailability = async () => {
      try {
        const { data, error } = await supabase
          .from('availability')
          .select('*')
          .eq('doctorId', profile.uid)
          .single();

        if (data && !error) {
          setWeeklySchedule(data.weeklySchedule || (data.slots as any)?.weeklySchedule || {});
          setBlockedDates(data.blockedDates || (data.slots as any)?.blockedDates || []);
        } else {
          // Initialize with default schedule
          const initialSchedule: WeeklySchedule = {};
          DAYS.forEach((day, index) => {
            initialSchedule[index.toString()] = {
              enabled: index !== 0 && index !== 6,
              slots: [
                { start: '09:00', end: '12:00', type: 'morning' },
                { start: '14:00', end: '17:00', type: 'evening' }
              ]
            };
          });
          setWeeklySchedule(initialSchedule);
        }
      } catch (error) {
        console.error('Error fetching availability:', error);
        toast.error('Failed to load availability settings');
      } finally {
        setLoading(false);
      }
    };

    fetchAvailability();
  }, [profile]);

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      await supabase.from('availability').upsert({
        doctorId: profile.uid,
        slots: { weeklySchedule, blockedDates },
        updatedAt: new Date().toISOString()
      });
      toast.success('Availability updated successfully!');
    } catch (error) {
      console.error('Error saving availability:', error);
      toast.error('Failed to save availability');
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (dayIndex: string) => {
    setWeeklySchedule(prev => ({
      ...prev,
      [dayIndex]: {
        ...prev[dayIndex],
        enabled: !prev[dayIndex].enabled
      }
    }));
  };

  const addSlot = (dayIndex: string) => {
    setWeeklySchedule(prev => ({
      ...prev,
      [dayIndex]: {
        ...prev[dayIndex],
        slots: [...prev[dayIndex].slots, { start: '09:00', end: '10:00', type: 'custom' }]
      }
    }));
  };

  const removeSlot = (dayIndex: string, slotIndex: number) => {
    setWeeklySchedule(prev => ({
      ...prev,
      [dayIndex]: {
        ...prev[dayIndex],
        slots: prev[dayIndex].slots.filter((_, i) => i !== slotIndex)
      }
    }));
  };

  const updateSlot = (dayIndex: string, slotIndex: number, field: keyof TimeSlot, value: string) => {
    setWeeklySchedule(prev => {
      const newSlots = [...prev[dayIndex].slots];
      newSlots[slotIndex] = { ...newSlots[slotIndex], [field]: value };
      return {
        ...prev,
        [dayIndex]: { ...prev[dayIndex], slots: newSlots }
      };
    });
  };

  const addBlockedDate = () => {
    if (!newBlockedDate) return;
    if (blockedDates.includes(newBlockedDate)) {
      toast.error('Date already blocked');
      return;
    }
    setBlockedDates(prev => [...prev, newBlockedDate].sort());
    setNewBlockedDate('');
  };

  const removeBlockedDate = (date: string) => {
    setBlockedDates(prev => prev.filter(d => d !== date));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-slate-900">Weekly Schedule</h3>
          <p className="text-slate-500">Define your regular working hours for each day of the week.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all flex items-center gap-2 shadow-lg shadow-teal-200 disabled:opacity-50"
        >
          {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <Save className="w-5 h-5" />}
          <span>Save Changes</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {DAYS.map((day, index) => {
          const dayIndex = index.toString();
          const schedule = weeklySchedule[dayIndex] || { enabled: false, slots: [] };

          return (
            <motion.div 
              key={dayIndex}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-6 rounded-3xl border transition-all ${schedule.enabled ? 'bg-white border-slate-100 shadow-lg shadow-slate-100' : 'bg-slate-50 border-slate-200 opacity-60'}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => toggleDay(dayIndex)}
                    className={`w-12 h-6 rounded-full transition-all relative ${schedule.enabled ? 'bg-teal-500' : 'bg-slate-300'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${schedule.enabled ? 'left-7' : 'left-1'}`}></div>
                  </button>
                  <h4 className="text-lg font-bold text-slate-900 w-28">{day}</h4>
                </div>

                {schedule.enabled && (
                  <div className="flex-1 space-y-3">
                    {schedule.slots.map((slot, sIndex) => (
                      <div key={sIndex} className="flex flex-wrap items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <input 
                            type="time" 
                            value={slot.start}
                            onChange={(e) => updateSlot(dayIndex, sIndex, 'start', e.target.value)}
                            className="bg-transparent font-bold text-slate-700 outline-none"
                          />
                          <span className="text-slate-400">to</span>
                          <input 
                            type="time" 
                            value={slot.end}
                            onChange={(e) => updateSlot(dayIndex, sIndex, 'end', e.target.value)}
                            className="bg-transparent font-bold text-slate-700 outline-none"
                          />
                        </div>
                        <select 
                          value={slot.type}
                          onChange={(e) => updateSlot(dayIndex, sIndex, 'type', e.target.value as any)}
                          className="bg-white px-3 py-1 rounded-lg text-xs font-bold text-slate-600 border border-slate-100 outline-none"
                        >
                          <option value="morning">Morning Session</option>
                          <option value="evening">Evening Session</option>
                          <option value="custom">Custom</option>
                        </select>
                        <button 
                          onClick={() => removeSlot(dayIndex, sIndex)}
                          className="p-2 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all ml-auto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button 
                      onClick={() => addSlot(dayIndex)}
                      className="flex items-center gap-2 text-teal-600 font-bold text-sm hover:bg-teal-50 px-4 py-2 rounded-xl transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      Add Session
                    </button>
                  </div>
                )}

                {!schedule.enabled && (
                  <p className="text-slate-400 font-medium italic">Closed / Not Available</p>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="pt-10 border-t border-slate-100">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-2xl font-bold text-slate-900">Blocked Dates</h3>
            <p className="text-slate-500">Select specific dates when you will be unavailable (holidays, vacations, etc.)</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100">
            <h4 className="font-bold text-slate-900 mb-4">Add Blocked Date</h4>
            <div className="flex gap-3">
              <input 
                type="date" 
                value={newBlockedDate}
                onChange={(e) => setNewBlockedDate(e.target.value)}
                min={format(new Date(), 'yyyy-MM-dd')}
                className="flex-1 px-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:border-teal-500 transition-all"
              />
              <button 
                onClick={addBlockedDate}
                className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
              >
                Block Date
              </button>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100">
            <h4 className="font-bold text-slate-900 mb-4">Currently Blocked</h4>
            <div className="flex flex-wrap gap-2">
              {blockedDates.length > 0 ? blockedDates.map(date => (
                <div key={date} className="flex items-center gap-2 bg-rose-50 text-rose-600 px-4 py-2 rounded-xl font-bold text-sm border border-rose-100">
                  <CalendarIcon className="w-4 h-4" />
                  {format(new Date(date), 'MMM do, yyyy')}
                  <button onClick={() => removeBlockedDate(date)} className="hover:text-rose-800">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )) : (
                <p className="text-slate-400 italic text-sm">No dates blocked</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorAvailabilityManager;
