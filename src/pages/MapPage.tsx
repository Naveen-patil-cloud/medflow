import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Phone, Clock, Star, ChevronRight, Navigation } from 'lucide-react';

const hospitals = [
  { name: "City General Hospital", distance: "0.8 km", rating: 4.8, address: "123 Health Ave, Downtown", phone: "(555) 123-4567", open: "24/7" },
  { name: "St. Mary's Medical Center", distance: "1.5 km", rating: 4.6, address: "456 Wellness Blvd, North", phone: "(555) 987-6543", open: "24/7" },
  { name: "Children's Specialty Clinic", distance: "2.3 km", rating: 4.9, address: "789 Care St, East Side", phone: "(555) 456-7890", open: "8 AM - 10 PM" }
];

const MapPage = () => {
  return (
    <div className="pt-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto pb-20">
      <div className="flex flex-col lg:flex-row gap-8 h-[calc(100vh-12rem)]">
        {/* List View */}
        <div className="lg:w-1/3 space-y-4 overflow-y-auto pr-2">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">Nearby Hospitals</h2>
          {hospitals.map((h, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white p-6 rounded-3xl border border-slate-100 shadow-lg shadow-slate-100 hover:border-teal-200 transition-all cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-slate-900 group-hover:text-teal-600 transition-colors">{h.name}</h3>
                <span className="text-xs font-bold text-teal-600 bg-teal-50 px-2 py-1 rounded-lg">{h.distance}</span>
              </div>
              <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span>{h.rating}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>{h.open}</span>
                </div>
              </div>
              <p className="text-sm text-slate-400 mb-4 flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {h.address}
              </p>
              <div className="flex gap-2">
                <button className="flex-1 py-2 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2">
                  <Phone className="w-4 h-4" />
                  Call
                </button>
                <button className="flex-1 py-2 bg-teal-600 text-white rounded-xl text-sm font-bold hover:bg-teal-700 transition-all flex items-center justify-center gap-2">
                  <Navigation className="w-4 h-4" />
                  Route
                </button>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Map View (Mock) */}
        <div className="flex-1 bg-slate-200 rounded-3xl relative overflow-hidden shadow-inner border border-slate-100">
          <div className="absolute inset-0 bg-[url('https://api.mapbox.com/styles/v1/mapbox/light-v10/static/-122.4194,37.7749,12/800x600?access_token=mock')] bg-cover bg-center opacity-50 grayscale"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-white/80 backdrop-blur-md p-8 rounded-3xl text-center max-w-sm shadow-2xl border border-white">
              <MapPin className="w-12 h-12 text-teal-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-slate-900 mb-2">Interactive Map</h3>
              <p className="text-slate-500 text-sm mb-6">Google Maps API integration would render here with real-time traffic and routing.</p>
              <button className="px-8 py-3 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-200">
                Enable Location
              </button>
            </div>
          </div>

          {/* Mock Markers */}
          {hospitals.map((_, i) => (
            <motion.div 
              key={i}
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.5 }}
              className="absolute p-2 bg-white rounded-full shadow-xl border-2 border-teal-500"
              style={{ top: `${30 + i * 15}%`, left: `${40 + i * 10}%` }}
            >
              <MapPin className="w-6 h-6 text-teal-600" />
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MapPage;
