import React, { useState } from 'react';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { motion } from 'framer-motion';
import { CreditCard, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface CheckoutFormProps {
  planName: string;
  price: string;
  onSuccess: () => Promise<void>;
  onCancel: () => void;
}

const CheckoutForm = ({ planName, price, onSuccess, onCancel }: CheckoutFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);

    const cardElement = elements.getElement(CardElement);

    if (!cardElement) {
      setLoading(false);
      return;
    }

    // In a real app, you would create a PaymentIntent on the server and confirm it here.
    // For this demo, we'll simulate a successful payment after a short delay.
    const { error, paymentMethod } = await stripe.createPaymentMethod({
      type: 'card',
      card: cardElement as any,
    });

    if (error) {
      toast.error(error.message || 'Payment failed');
      setLoading(false);
    } else {
      console.log('[PaymentMethod]', paymentMethod);
      // Simulate server-side processing
      setTimeout(async () => {
        await onSuccess();
        setLoading(false);
      }, 1500);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white max-w-md w-full rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-teal-500" />
        
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-2xl font-bold text-slate-900">Complete Payment</h3>
            <p className="text-slate-500 text-sm">Subscribe to {planName} plan</p>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black text-teal-600">{price}</span>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Per Month</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
            <div className="flex items-center gap-2 mb-4 text-slate-700 font-bold text-sm">
              <CreditCard className="w-4 h-4" />
              <span>Card Details</span>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 focus-within:border-teal-500 transition-all">
              <CardElement 
                options={{
                  style: {
                    base: {
                      fontSize: '16px',
                      color: '#0f172a',
                      '::placeholder': {
                        color: '#94a3b8',
                      },
                    },
                    invalid: {
                      color: '#ef4444',
                    },
                  },
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 justify-center">
            <ShieldCheck className="w-4 h-4 text-teal-500" />
            <span>Secure, encrypted payment via Stripe</span>
          </div>

          <div className="flex flex-col gap-3">
            <button 
              type="submit"
              disabled={!stripe || loading}
              className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold text-lg transition-all shadow-xl shadow-teal-100 flex items-center justify-center gap-2 hover:bg-teal-700 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Pay {price}</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
            <button 
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="w-full py-3 text-slate-400 font-bold hover:text-slate-600 transition-all"
            >
              Cancel
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default CheckoutForm;
