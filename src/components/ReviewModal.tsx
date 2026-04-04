import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, X, Send } from 'lucide-react';
import { db, addDoc, collection } from '../firebase';
import { toast } from 'react-hot-toast';

interface ReviewModalProps {
  appointment: any;
  onClose: () => void;
}

const ReviewModal = ({ appointment, onClose }: ReviewModalProps) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'reviews'), {
        patientId: appointment.patientId,
        doctorId: appointment.doctorId,
        patientName: appointment.patientName,
        rating,
        comment,
        createdAt: new Date().toISOString(),
        appointmentId: appointment.id
      });
      toast.success('Review submitted! Thank you.');
      onClose();
    } catch (error) {
      console.error(error);
      toast.error('Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white max-w-md w-full rounded-3xl p-8 shadow-2xl relative"
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-600"
        >
          <X className="w-6 h-6" />
        </button>

        <h3 className="text-2xl font-bold text-slate-900 mb-2">Rate your visit</h3>
        <p className="text-slate-500 mb-8">How was your appointment with Dr. {appointment.doctorName}?</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="transition-all hover:scale-110"
              >
                <Star 
                  className={`w-10 h-10 ${
                    star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                  }`} 
                />
              </button>
            ))}
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Your Feedback</label>
            <textarea 
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience..."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:border-teal-500 min-h-[100px]"
              required
            />
          </div>

          <button 
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
            <Send className="w-5 h-5" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default ReviewModal;
