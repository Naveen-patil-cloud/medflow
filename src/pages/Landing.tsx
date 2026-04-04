import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Stethoscope, ShieldCheck, Clock, Zap, Heart, Star, ArrowRight, Activity, Users, MapPin, Calendar, Phone, Headphones, HelpCircle } from 'lucide-react';

const Landing = () => {
  return (
    <div className="pt-20 bg-slate-50 min-h-screen">
      {/* Hero Section */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-12">
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="flex-1 text-center lg:text-left"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-teal-100 text-teal-700 rounded-full text-sm font-bold mb-6">
                <Zap className="w-4 h-4" />
                <span>AI-Powered Healthcare</span>
              </div>
              <h1 className="text-5xl lg:text-7xl font-extrabold text-slate-900 leading-tight mb-6">
                Healthcare that <span className="text-teal-600">Thinks</span> for You.
              </h1>
              <p className="text-xl text-slate-600 mb-10 max-w-2xl mx-auto lg:mx-0">
                Book appointments instantly, analyze symptoms with AI, and access emergency care with one click. MedFlow AI is your premium digital health companion.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link 
                  to="/login?role=patient"
                  className="px-8 py-4 bg-teal-600 text-white rounded-2xl font-bold text-lg hover:bg-teal-700 transition-all shadow-xl shadow-teal-200 flex items-center justify-center gap-2 group"
                >
                  Patient Login
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link 
                  to="/login?role=doctor"
                  className="px-8 py-4 bg-white text-blue-600 border-2 border-blue-100 rounded-2xl font-bold text-lg hover:bg-blue-50 transition-all flex items-center justify-center gap-2"
                >
                  Doctor Login
                </Link>
                <Link 
                  to="/login?role=admin"
                  className="px-8 py-4 bg-white text-slate-900 border-2 border-slate-100 rounded-2xl font-bold text-lg hover:bg-slate-50 transition-all flex items-center justify-center gap-2"
                >
                  Management Login
                </Link>
              </div>
              <div className="mt-12 flex items-center gap-8 justify-center lg:justify-start grayscale opacity-50">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6" />
                  <span className="font-bold text-slate-800">HIPAA Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <Activity className="w-6 h-6" />
                  <span className="font-bold text-slate-800">24/7 Support</span>
                </div>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="flex-1 relative"
            >
              <div className="relative z-10 rounded-3xl overflow-hidden shadow-2xl border-8 border-white">
                <img 
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=1000" 
                  alt="Doctor with tablet" 
                  className="w-full h-auto"
                />
              </div>
              {/* Floating Cards */}
              <motion.div 
                animate={{ y: [0, -20, 0] }}
                transition={{ duration: 4, repeat: Infinity }}
                className="absolute -top-10 -right-10 z-20 bg-white p-6 rounded-2xl shadow-xl border border-slate-100 hidden sm:block"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-teal-100 rounded-xl">
                    <Clock className="w-6 h-6 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500 font-medium">Next Slot</p>
                    <p className="text-lg font-bold text-slate-900">10:30 AM Today</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════ */}
      {/* HELPLINE SECTION - For uneducated / non-tech users         */}
      {/* ══════════════════════════════════════════════════════════════ */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-teal-600 via-teal-700 to-blue-700 relative overflow-hidden">
        {/* Background Decorations */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-72 h-72 bg-white rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        </div>

        <div className="max-w-5xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center"
          >
            {/* Pulsing Phone Icon */}
            <div className="relative inline-flex mb-8">
              <div className="absolute inset-0 bg-white/30 rounded-full animate-ping" />
              <div className="relative w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-2xl shadow-teal-900/40 helpline-pulse">
                <Phone className="w-12 h-12 text-teal-600" />
              </div>
            </div>

            <h2 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
              Need Help? Call Us!
            </h2>
            <p className="text-xl text-white/90 mb-2 max-w-2xl mx-auto">
              Can't use the app? Don't worry — our team will help you book your appointment over the phone.
            </p>
            <p className="text-lg text-white/70 mb-8 max-w-2xl mx-auto">
              क्या आपको मदद चाहिए? हमें कॉल करें — हम आपकी अपॉइंटमेंट बुक करेंगे।
            </p>

            {/* Phone Number - Large and Clickable */}
            <a
              href="tel:18006333569"
              className="inline-flex items-center gap-4 px-10 py-6 bg-white rounded-3xl shadow-2xl shadow-teal-900/30 hover:scale-105 transition-all duration-300 group mb-8"
            >
              <div className="w-14 h-14 bg-teal-100 rounded-2xl flex items-center justify-center group-hover:bg-teal-200 transition-colors">
                <Phone className="w-7 h-7 text-teal-600" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold text-teal-600 uppercase tracking-wider">Toll-Free Helpline</p>
                <p className="text-3xl md:text-4xl font-black text-slate-900 tracking-wide">1800-633-3569</p>
              </div>
            </a>

            {/* Features */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto mt-8">
              {[
                { 
                  icon: Headphones, 
                  title: 'Free to Call', 
                  desc: 'No charges for calling. Available for everyone.'
                },
                { 
                  icon: Clock, 
                  title: 'Available 9 AM - 9 PM', 
                  desc: 'Our team helps you 7 days a week.'
                },
                { 
                  icon: HelpCircle, 
                  title: 'Book via Phone', 
                  desc: 'We will find a doctor and book for you.'
                },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.15 }}
                  className="p-6 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 text-center"
                >
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <item.icon className="w-6 h-6 text-white" />
                  </div>
                  <h4 className="font-bold text-white mb-1">{item.title}</h4>
                  <p className="text-sm text-white/70">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Join Our Network */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-slate-50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Join Our Network</h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">Select your role to get started with MedFlow AI.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { 
                role: 'patient', 
                title: "For Patients", 
                desc: "Book appointments, track health records, and use AI symptom checker.", 
                icon: Heart, 
                color: "bg-teal-600",
                hover: "hover:bg-teal-700"
              },
              { 
                role: 'doctor', 
                title: "For Doctors", 
                desc: "Manage your schedule, view patient history, and grow your practice.", 
                icon: Stethoscope, 
                color: "bg-blue-600",
                hover: "hover:bg-blue-700"
              },
              { 
                role: 'admin', 
                title: "For Management", 
                desc: "Oversee clinic operations, manage staff, and analyze performance.", 
                icon: ShieldCheck, 
                color: "bg-slate-900",
                hover: "hover:bg-slate-800"
              }
            ].map((item, i) => (
              <motion.div 
                key={i}
                whileHover={{ scale: 1.02 }}
                className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 flex flex-col items-center text-center"
              >
                <div className={`p-6 rounded-3xl mb-6 ${item.color} text-white shadow-lg`}>
                  <item.icon className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">{item.title}</h3>
                <p className="text-slate-500 mb-8 leading-relaxed">{item.desc}</p>
                <Link 
                  to={`/login?role=${item.role}`}
                  className={`w-full py-4 ${item.color} ${item.hover} text-white rounded-2xl font-bold transition-all shadow-lg flex items-center justify-center gap-2`}
                >
                  Login / Register
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">Smart Features for Modern Care</h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">Everything you need to manage your health efficiently in one place.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Activity, title: "AI Symptom Checker", desc: "Instantly analyze symptoms and get doctor recommendations using advanced AI models.", color: "bg-blue-50 text-blue-600" },
              { icon: Calendar, title: "Smart Scheduling", desc: "Real-time calendar booking with instant confirmation and automated reminders.", color: "bg-teal-50 text-teal-600" },
              { icon: Zap, title: "Emergency Response", desc: "One-click emergency booking system that auto-assigns the nearest available specialist.", color: "bg-rose-50 text-rose-600" }
            ].map((feature, i) => (
              <motion.div 
                key={i}
                whileHover={{ y: -10 }}
                className="p-8 rounded-3xl border border-slate-100 hover:shadow-2xl hover:shadow-slate-200 transition-all duration-300"
              >
                <div className={`p-4 rounded-2xl w-fit mb-6 ${feature.color}`}>
                  <feature.icon className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
