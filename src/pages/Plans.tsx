import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Zap, Star, ShieldCheck, ArrowRight, CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { toast } from 'react-hot-toast';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import CheckoutForm from '../components/CheckoutForm';

// Initialize Stripe with public key from environment variables
// @ts-ignore
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY || 'pk_test_placeholder');

const Plans = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<any | null>(null);

  const plans = [
    {
      id: 'free',
      name: 'Free',
      price: '$0',
      desc: 'Basic healthcare access for individuals.',
      features: ['3 AI Symptom Checks/mo', 'Standard Booking', 'Basic Dashboard', 'Email Support'],
      color: 'bg-slate-50 text-slate-900',
      btnColor: 'bg-slate-200 text-slate-700 hover:bg-slate-300'
    },
    {
      id: 'pro',
      name: 'Pro',
      price: '$19',
      desc: 'Enhanced care with priority features.',
      features: ['Unlimited AI Checks', 'Priority Booking', 'Emergency Access', '24/7 Chat Support', 'Medical History Export'],
      color: 'bg-teal-600 text-white',
      btnColor: 'bg-white text-teal-700 hover:bg-teal-50',
      popular: true
    },
    {
      id: 'premium',
      name: 'Premium',
      price: '$49',
      desc: 'Complete family health management.',
      features: ['Family Accounts (up to 4)', 'Home Visit Priority', 'Personal Health Coach', 'Advanced Analytics', 'Insurance Integration'],
      color: 'bg-slate-900 text-white',
      btnColor: 'bg-teal-500 text-white hover:bg-teal-400'
    }
  ];

  const handleSubscribe = async (planId: string) => {
    if (!profile) return;
    
    const plan = plans.find(p => p.id === planId);
    if (!plan) return;

    if (plan.id === 'free') {
      // Free plan doesn't need checkout
      setLoading('free');
      try {
        await supabase.from('users').update({
          subscription: {
            type: 'free',
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          }
        }).eq('uid', profile.uid);
        toast.success(`Successfully subscribed to FREE plan!`);
      } catch (error) {
        toast.error('Subscription failed');
      } finally {
        setLoading(null);
      }
    } else {
      // Show checkout form for paid plans
      setSelectedPlan(plan);
    }
  };

  const handlePaymentSuccess = async () => {
    if (!profile || !selectedPlan) return;
    
    try {
      await supabase.from('users').update({
        subscription: {
          type: selectedPlan.id,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        }
      }).eq('uid', profile.uid);
      toast.success(`Successfully subscribed to ${selectedPlan.name.toUpperCase()}!`);
      setSelectedPlan(null);
    } catch (error) {
      toast.error('Subscription failed');
    }
  };

  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-20">
      <div className="text-center mb-16">
        <h2 className="text-4xl lg:text-5xl font-extrabold text-slate-900 mb-4">Choose Your Care Plan</h2>
        <p className="text-lg text-slate-500 max-w-2xl mx-auto">Get the best healthcare experience with our premium subscription plans.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan, i) => (
          <motion.div 
            key={plan.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`relative p-8 rounded-[2.5rem] shadow-2xl flex flex-col ${plan.color} ${plan.popular ? 'scale-105 z-10' : ''}`}
          >
            {plan.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-amber-400 text-slate-900 text-xs font-black uppercase rounded-full tracking-widest">
                Most Popular
              </div>
            )}
            <div className="mb-8">
              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black">{plan.price}</span>
                <span className="text-sm opacity-70">/month</span>
              </div>
              <p className="mt-4 text-sm opacity-80">{plan.desc}</p>
            </div>

            <div className="flex-1 space-y-4 mb-10">
              {plan.features.map((feature, j) => (
                <div key={j} className="flex items-center gap-3">
                  <CheckCircle2 className={`w-5 h-5 ${plan.id === 'pro' ? 'text-teal-300' : 'text-teal-500'}`} />
                  <span className="text-sm font-medium">{feature}</span>
                </div>
              ))}
            </div>

            <button 
              onClick={() => handleSubscribe(plan.id)}
              disabled={loading !== null || profile?.subscription?.type === plan.id}
              className={`w-full py-4 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-2 ${plan.btnColor} disabled:opacity-50`}
            >
              {loading === plan.id ? 'Processing...' : profile?.subscription?.type === plan.id ? 'Current Plan' : 'Select Plan'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </motion.div>
        ))}
      </div>

      {selectedPlan && (
        <Elements stripe={stripePromise}>
          <CheckoutForm 
            planName={selectedPlan.name}
            price={selectedPlan.price}
            onSuccess={handlePaymentSuccess}
            onCancel={() => setSelectedPlan(null)}
          />
        </Elements>
      )}

      <div className="mt-20 p-10 bg-white rounded-[2.5rem] border border-slate-100 shadow-xl flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <div className="p-4 bg-teal-50 rounded-2xl">
            <CreditCard className="w-8 h-8 text-teal-600" />
          </div>
          <div>
            <h4 className="text-xl font-bold text-slate-900">Secure Payments</h4>
            <p className="text-slate-500">We use Stripe for secure, encrypted payment processing.</p>
          </div>
        </div>
        <div className="flex items-center gap-8 grayscale opacity-50">
          <img src="https://upload.wikimedia.org/wikipedia/commons/b/ba/Stripe_Logo%2C_revised_2016.svg" alt="Stripe" className="h-8" />
          <ShieldCheck className="w-8 h-8" />
        </div>
      </div>
    </div>
  );
};

export default Plans;
