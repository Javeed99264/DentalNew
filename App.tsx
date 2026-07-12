import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Phone, Calendar, MapPin, Wallet, Clock, Shield, Activity, Award, 
  X, ChevronRight, ChevronLeft, Sparkles, Stethoscope, Check, Menu, Eye, 
  MessageSquare, Lock, Unlock, RefreshCw, Search, Trash2, Download, 
  Mail, ArrowLeft, KeyRound, CheckCircle2, ShieldAlert, Heart, Zap, Sparkle
} from 'lucide-react';

import SEOConfig from './components/SEOConfig';
import BookingWizard from './components/BookingWizard';
import Dashboards from './components/Dashboards';
import BlogSection from './components/BlogSection';
import GallerySection from './components/GallerySection';
import ContactSection from './components/ContactSection';

import { CLINIC_INFO, DOCTORS, NEURO_SERVICES, ORTHO_SERVICES, TESTIMONIALS, FAQS } from './data';
import { DoctorProfile } from './types';

const NEURO_TESTIMONIALS_STATIC = [
  {
    id: 1,
    name: "Sanjib Baraik",
    text: "Good treatment and medicine are really effective. Dr. Rajib Dutta is very kind and the staff are also supportive.",
    rating: 5,
    date: "Verified Review"
  },
  {
    id: 2,
    name: "Best Dr. Nerve from Kokrajhar",
    text: "Best doctor for nerve-related problems. Excellent treatment and quick recovery.",
    rating: 5,
    date: "Verified Review"
  },
  {
    id: 3,
    name: "Ranjit Talukder",
    text: "Neurology treatment was excellent and recovery was very fast.",
    rating: 5,
    date: "Verified Review"
  },
  {
    id: 4,
    name: "Asha Das",
    text: "Best doctor for headache treatment. Excellent results with minimal tests and appropriate medicines.",
    rating: 5,
    date: "Verified Review"
  }
];

const ORTHO_TESTIMONIALS_STATIC = [
  {
    id: 1,
    name: "Mandrita Roy",
    text: "Dr. Swatilekha Roy Sarkar is truly exceptional. The clinic is well connected and easily accessible. Reasonable pricing with excellent care. Highly recommended.",
    rating: 5,
    date: "Verified Review"
  },
  {
    id: 2,
    name: "Kaustav Bhowmik",
    text: "I had a great experience. The clinic is clean and hygienic, equipment is sterilized, service is quick, and prices are reasonable. Very comfortable visit.",
    rating: 5,
    date: "Verified Review"
  },
  {
    id: 3,
    name: "Subha Das",
    text: "Exceptional care from the moment I entered. The staff were welcoming and Dr. Swatilekha Roy Sarkar provided compassionate and professional treatment.",
    rating: 5,
    date: "Verified Review"
  },
  {
    id: 4,
    name: "Priyanjana Ray",
    text: "My orthodontic treatment with Dr. Swatilekha Roy Sarkar was fantastic. My teeth are perfectly aligned and the clinic environment is clean and hygienic.",
    rating: 5,
    date: "Verified Review"
  }
];

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bookingWizardOpen, setBookingWizardOpen] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState<'neuro' | 'ortho' | undefined>(undefined);
  const [activeDoctorDetail, setActiveDoctorDetail] = useState<DoctorProfile | null>(null);

  const [doctors, setDoctors] = useState<DoctorProfile[]>(() => {
    const cached = localStorage.getItem('clinic_doctors');
    return cached ? JSON.parse(cached) : DOCTORS;
  });

  const [neuroServices, setNeuroServices] = useState<any[]>(() => {
    const cached = localStorage.getItem('clinic_neuro_services');
    return cached ? JSON.parse(cached) : NEURO_SERVICES;
  });

  const [orthoServices, setOrthoServices] = useState<any[]>(() => {
    const cached = localStorage.getItem('clinic_ortho_services');
    return cached ? JSON.parse(cached) : ORTHO_SERVICES;
  });

  const [dbSchedules, setDbSchedules] = useState<any[]>([]);
  
  // Navigation active tab
  const [currentSection, setCurrentSection] = useState<'public' | 'dashboard'>('public');

  // Array containing both raw image links
  const posters = [
    "https://raw.githubusercontent.com/karsan6854-cpu/Pic/0ee72aad29a17ab49f1d672dbb963f280df36705/neurologist-poster.png",
    "https://raw.githubusercontent.com/karsan6854-cpu/Pic/0ee72aad29a17ab49f1d672dbb963f280df36705/orthodontist-poster.png"
  ];

  // Rotating poster state
  const [activePoster, setActivePoster] = useState(0);

  // States for independent page switching in the testimonial columns
  const [neuroPage, setNeuroPage] = useState(0);
  const [orthoPage, setOrthoPage] = useState(0);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setActivePoster((prev) => (prev === 0 ? 1 : 0));
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Fetch schedules from Supabase on mount
  React.useEffect(() => {
    async function loadSchedules() {
      try {
        const { getSchedules } = await import('./supabase');
        const scheds = await getSchedules();
        setDbSchedules(scheds || []);
      } catch (e) {
        console.error("Error loading schedules in App:", e);
      }
    }
    loadSchedules();
    const interval = setInterval(loadSchedules, 5000); // 5-second poll for real-time auto-synchronization
    return () => clearInterval(interval);
  }, [bookingWizardOpen, currentSection]);

  // Trigger Booking wizard directly for a specific doctor
  const handleBookAppointment = (doctorId?: 'neuro' | 'ortho') => {
    setSelectedDoctorId(doctorId);
    setBookingWizardOpen(true);
  };

  const groupSchedulesForLanding = (schedules: any[]) => {
    const groups: { [key: string]: any[] } = {};
    schedules.forEach(s => {
      const days = s.days.trim();
      if (!groups[days]) {
        groups[days] = [];
      }
      const isDuplicate = groups[days].some(existing => 
        existing.session.toLowerCase().trim() === s.session.toLowerCase().trim() &&
        existing.startTime.trim() === s.startTime.trim() &&
        existing.endTime.trim() === s.endTime.trim()
      );
      if (!isDuplicate) {
        groups[days].push(s);
      }
    });
    return Object.keys(groups).map(days => ({
      days,
      sessions: groups[days]
    }));
  };

  const neuroGrouped = groupSchedulesForLanding(dbSchedules.filter(s => s.doctorId === 'neuro'));
  const orthoGrouped = groupSchedulesForLanding(dbSchedules.filter(s => s.doctorId === 'ortho'));

  return (
    <div className="min-h-screen bg-slate-50/40 text-slate-700 antialiased font-sans">
      
      {/* Dynamic SEO Injector with Schema.org Microdata JSON-LD scripts */}
      <SEOConfig />

      {/* ----------------- CLINICAL BOOKING BANNER ----------------- */}
      <div className="bg-gradient-to-r from-teal-900 to-slate-900 text-white py-2 px-4 text-center text-[11px] font-bold tracking-wider uppercase flex items-center justify-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
        </span>
        <span>Booking Number: {CLINIC_INFO.phoneDisplay}</span>
        <span className="hidden sm:inline">|</span>
        <span className="hidden sm:inline">Advanced Neurology & Modern Smile Aligners Centre</span>
      </div>

      {/* ----------------- NAVBAR ----------------- */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            
            {/* Logo */}
            <a 
              href="#home" 
              onClick={() => setCurrentSection('public')}
              className="flex items-center gap-2.5 group cursor-pointer"
            >
              <img 
                src="https://raw.githubusercontent.com/karsan6854-cpu/Pic/21d226b33366ee4dae391367449eba55de23dfb7/elite-neurocare-favicon.png" 
                alt="Elite Neurocare Logo" 
                className="h-9 w-9 object-contain group-hover:scale-105 transition-transform" 
                referrerPolicy="no-referrer"
              />
              <div>
                <h1 className="text-sm sm:text-base font-serif font-black tracking-tight text-slate-800 uppercase flex items-center gap-1 leading-none">
                  <span>Elite Neurocare</span>
                </h1>
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-teal-600 mt-0.5 leading-none">
                  &amp; ORTHODONTIC CENTRE
                </p>
              </div>
            </a>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-7 text-xs font-bold text-slate-600 uppercase tracking-wider">
              {currentSection === 'public' ? (
                <>
                  <a href="#about" className="hover:text-teal-600 transition-colors">About Clinic</a>
                  <a href="#doctors" className="hover:text-teal-600 transition-colors">Our Doctors</a>
                  <a href="#services" className="hover:text-teal-600 transition-colors">Specialties</a>
                  <a href="#gallery" className="hover:text-teal-600 transition-colors">Gallery</a>
                  <a href="#testimonials" className="hover:text-teal-600 transition-colors">Testimonials</a>
                  <a href="#blog" className="hover:text-teal-600 transition-colors">Health Blog</a>
                  <a href="#contact" className="hover:text-teal-600 transition-colors">Contact</a>
                </>
              ) : (
                <button 
                  onClick={() => setCurrentSection('public')} 
                  className="hover:text-teal-600 transition-colors flex items-center gap-1 text-teal-700 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Return to Website Homepage</span>
                </button>
              )}
            </nav>

            {/* Quick Action buttons */}
            <div className="hidden sm:flex items-center gap-3">
              <button
                onClick={() => setCurrentSection(currentSection === 'public' ? 'dashboard' : 'public')}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                  currentSection === 'dashboard'
                    ? 'bg-teal-50 border-teal-200 text-teal-800'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{currentSection === 'dashboard' ? 'Exit Portal' : 'Clinical Portal'}</span>
              </button>

              <button
                onClick={() => handleBookAppointment()}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md shadow-teal-600/10 hover:shadow-teal-600/15 transition-all flex items-center gap-1 cursor-pointer"
                id="book-appointment-navbar-button"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Appointment</span>
              </button>
            </div>

            {/* Mobile menu toggle */}
            <div className="flex lg:hidden items-center gap-2">
              <button
                onClick={() => handleBookAppointment()}
                className="px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold text-[10px] rounded-lg tracking-wider uppercase flex items-center gap-1"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book</span>
              </button>
              
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
              >
                <Menu className="w-5 h-5" />
              </button>
            </div>

          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-white border-t border-slate-100 overflow-hidden"
            >
              <div className="px-4 py-6 space-y-4 text-sm font-bold text-slate-600 flex flex-col uppercase tracking-wider">
                <a href="#about" onClick={() => { setMobileMenuOpen(false); setCurrentSection('public'); }} className="hover:text-teal-600">About Clinic</a>
                <a href="#doctors" onClick={() => { setMobileMenuOpen(false); setCurrentSection('public'); }} className="hover:text-teal-600">Our Doctors</a>
                <a href="#services" onClick={() => { setMobileMenuOpen(false); setCurrentSection('public'); }} className="hover:text-teal-600">Specialties</a>
                <a href="#gallery" onClick={() => { setMobileMenuOpen(false); setCurrentSection('public'); }} className="hover:text-teal-600">Gallery</a>
                <a href="#testimonials" onClick={() => { setMobileMenuOpen(false); setCurrentSection('public'); }} className="hover:text-teal-600">Testimonials</a>
                <a href="#blog" onClick={() => { setMobileMenuOpen(false); setCurrentSection('public'); }} className="hover:text-teal-600">Health Blog</a>
                <a href="#contact" onClick={() => { setMobileMenuOpen(false); setCurrentSection('public'); }} className="hover:text-teal-600">Contact</a>
                
                <hr className="border-slate-100" />
                
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setCurrentSection(currentSection === 'public' ? 'dashboard' : 'public');
                  }}
                  className="text-left font-bold text-teal-700 flex items-center gap-1.5"
                >
                  <Lock className="w-4 h-4" />
                  <span>{currentSection === 'dashboard' ? 'Exit Portal' : 'Staff & Patient Portal'}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ----------------- MAIN VIEW CONFIGURATION ----------------- */}
      <main>
        <AnimatePresence mode="wait">
          
          {/* A. SECURE BILLING & CLINICAL ROLE-BASED DASHBOARD SECTION */}
          {currentSection === 'dashboard' ? (
            <motion.div
              key="dashboard-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="animate-fadeIn"
            >
              <Dashboards 
                doctors={doctors}
                setDoctors={setDoctors}
                neuroServices={neuroServices}
                setNeuroServices={setNeuroServices}
                orthoServices={orthoServices}
                setOrthoServices={setOrthoServices}
              />
            </motion.div>
          ) : (
            
            /* B. DUAL-SPECIALTY Landing Page PUBLIC VIEW */
            <motion.div
              key="public-landing-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-0"
            >
              
              {/* ----------------- 1. HERO SECTION ----------------- */}
              <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/60 via-white to-slate-50 py-8 sm:py-12 lg:py-16" id="home">
                {/* Floating animated particles backdrop */}
                <div className="absolute inset-0 pointer-events-none opacity-45">
                  <div className="absolute top-1/4 left-1/10 w-4 h-4 bg-teal-400 rounded-full blur-xl animate-bounce" style={{ animationDuration: '6s' }} />
                  <div className="absolute top-1/2 right-1/10 w-6 h-6 bg-blue-300 rounded-full blur-2xl animate-pulse" style={{ animationDuration: '8s' }} />
                  <div className="absolute bottom-1/5 left-1/3 w-5 h-5 bg-teal-200 rounded-full blur-lg animate-bounce" style={{ animationDuration: '5s' }} />
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col gap-10 lg:gap-14">
                  
                  {/* Top Split Layout: Content left & Rotating 3D posters right */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                    
                    {/* Left-side Text & Quick Action Buttons */}
                    <div className="lg:col-span-7 space-y-4 text-left max-w-xl">
                      <span className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-teal-50 text-teal-800 font-bold text-[11px] uppercase tracking-widest border border-teal-100 shadow-sm">
                        <Sparkles className="w-3.5 h-3.5 text-teal-600 animate-spin" style={{ animationDuration: '3s' }} />
                        <span>Co-Equal Senior Specialist Clinic</span>
                      </span>
                      <h2 className="text-2xl sm:text-4xl lg:text-[40px] font-serif font-black tracking-tight text-slate-800 leading-snug lg:leading-tight">
                        Where Advanced Neurology <br className="hidden md:inline" /> Meets Modern Orthodontics
                      </h2>
                      <p className="text-slate-500 text-sm leading-relaxed font-medium">
                        Receive state-of-the-art neurological care and elite cosmetic dental alignment in our highly hygienic multi-specialty clinical hub.
                      </p>
                      
                      <div className="flex flex-wrap gap-3.5 pt-2">
                        <button
                          onClick={() => handleBookAppointment()}
                          className="px-5 py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-md shadow-teal-600/10 hover:shadow-teal-600/15 transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Calendar className="w-4 h-4" />
                          <span>Book Appointment</span>
                        </button>
                        <a
                          href="#doctors"
                          className="px-5 py-3 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-xl transition-all flex items-center justify-center cursor-pointer"
                        >
                          <span>Our Doctors</span>
                        </a>
                      </div>
                    </div>

                    {/* Right-side Rotating 3D Posters */}
                    <div className="lg:col-span-5 flex justify-center items-center">
                      <div className="relative w-full max-w-[320px] sm:max-w-[340px] aspect-[3/4] flex justify-center items-center" style={{ perspective: '1200px' }}>
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={activePoster}
                            initial={{ rotateY: -180, opacity: 0 }}
                            animate={{ rotateY: 0, opacity: 1 }}
                            exit={{ rotateY: 180, opacity: 0 }}
                            transition={{ duration: 0.8, ease: "easeInOut" }}
                            style={{ transformStyle: 'preserve-3d' }}
                            className="w-full h-full rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 bg-white cursor-pointer relative"
                            onClick={() => handleBookAppointment(activePoster === 0 ? 'neuro' : 'ortho')}
                          >
                            <img
                              src={posters[activePoster]}
                              alt={activePoster === 0 ? "Neurologist Poster" : "Orthodontist Poster"}
                              className="w-full h-full object-contain select-none bg-white rounded-3xl"
                              referrerPolicy="no-referrer"
                            />
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Fold: Dual Equal Doctor Cards (Slightly larger and positioned dynamically) */}
                  <div id="doctors" className="grid grid-cols-1 md:grid-cols-2 gap-10 max-w-6xl mx-auto scroll-mt-24">
                    
                    {/* Doctor 1: Dr. Rajib Dutta (Neurology) */}
                    <div className="relative group bg-white/60 backdrop-blur-md rounded-3xl p-8 sm:p-10 border border-slate-200/60 shadow-xl hover:shadow-2xl hover:border-teal-400/50 transition-all flex flex-col justify-between gap-8 overflow-hidden">
                      {/* Gradient glow accent */}
                      <div className="absolute -top-16 -left-16 w-36 h-36 bg-teal-100/40 rounded-full blur-2xl group-hover:bg-teal-200/50 transition-colors" />
                      
                      <div className="space-y-6 relative z-10">
                        <div className="flex items-start justify-between">
                          <span className="px-3.5 py-1 rounded-full bg-teal-100 text-teal-800 font-bold text-[10px] uppercase tracking-wider">
                            Neurology Division
                          </span>
                          <Heart className="w-5 h-5 text-teal-600/60 animate-pulse" />
                        </div>
                        
                        <div>
                          <h3 className="text-3xl font-serif font-bold text-slate-800">Dr. Rajib Dutta</h3>
                          <p className="text-xs font-bold text-teal-700 uppercase tracking-widest mt-1">Senior Consultant Neurologist</p>
                        </div>

                        <div className="space-y-2.5 text-xs sm:text-sm text-slate-500 font-medium">
                          <p className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-teal-600 font-extrabold" />
                            <span>{doctors[0].degrees.join(', ')}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-teal-600 font-extrabold" />
                            <span>{doctors[0].experience}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-teal-600 font-extrabold" />
                            <span>Stroke, Epilepsy, Migraine & Vertigo Spec.</span>
                          </p>
                        </div>

                        {/* Consultation timings display */}
                        <div className="p-4 bg-teal-50/40 rounded-2xl border border-teal-100/30 space-y-2 font-sans">
                          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5 pb-1 border-b border-teal-200/30">
                            <Clock className="w-3.5 h-3.5 text-teal-600" />
                            <span>Consultation Timings</span>
                          </p>
                          {neuroGrouped.length > 0 ? (
                            <div className="space-y-3">
                              {neuroGrouped.map((group, idx) => (
                                <div key={idx} className="text-xs sm:text-sm font-bold text-slate-700 flex flex-col md:flex-row md:justify-between items-start gap-1 border-b border-dashed border-teal-100 last:border-0 pb-2.5 last:pb-0">
                                  <span className="text-slate-800 font-extrabold">{group.days}</span>
                                  <div className="flex flex-col gap-1 items-start md:items-end w-full md:w-auto">
                                    {group.sessions.map((sess, sIdx) => (
                                      <span key={sIdx} className="text-teal-700 font-bold">
                                        {sess.session} : {sess.startTime} – {sess.endTime}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs sm:text-sm font-bold text-slate-700 whitespace-pre-line">{doctors[0].timings}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 relative z-10 pt-6 border-t border-slate-100">
                        <button
                          onClick={() => handleBookAppointment('neuro')}
                          className="flex-1 py-3.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-md shadow-teal-600/10 hover:shadow-teal-600/15 transition-all text-center cursor-pointer"
                        >
                          Book Appointment (₹{doctors[0].consultationFee})
                        </button>
                        <button
                          onClick={() => setActiveDoctorDetail(doctors[0])}
                          className="py-3.5 px-6 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-xl transition-all cursor-pointer"
                        >
                          Know Clinical Profile
                        </button>
                      </div>
                    </div>

                    {/* Doctor 2: Dr. Swatilekha Roy Sarkar (Orthodontics) */}
                    <div className="relative group bg-white/60 backdrop-blur-md rounded-3xl p-8 sm:p-10 border border-slate-200/60 shadow-xl hover:shadow-2xl hover:border-blue-400/50 transition-all flex flex-col justify-between gap-8 overflow-hidden">
                      {/* Gradient glow accent */}
                      <div className="absolute -top-16 -right-16 w-36 h-36 bg-blue-100/40 rounded-full blur-2xl group-hover:bg-blue-200/50 transition-colors" />

                      <div className="space-y-6 relative z-10">
                        <div className="flex items-start justify-between">
                          <span className="px-3.5 py-1 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px] uppercase tracking-wider">
                            Orthodontic & Dental Division
                          </span>
                          <Sparkle className="w-5 h-5 text-blue-600/60 animate-spin" style={{ animationDuration: '5s' }} />
                        </div>

                        <div>
                          <h3 className="text-3xl font-serif font-bold text-slate-800">Dr. Swatilekha Roy Sarkar</h3>
                          <p className="text-xs font-bold text-blue-700 uppercase tracking-widest mt-1">Chief Dental Surgeon & Orthodontist</p>
                        </div>

                        <div className="space-y-2.5 text-xs sm:text-sm text-slate-500 font-medium">
                          <p className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-blue-600 font-extrabold" />
                            <span>{doctors[1].degrees.join(', ')}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-blue-600 font-extrabold" />
                            <span>{doctors[1].experience}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Check className="w-4 h-4 text-blue-600 font-extrabold" />
                            <span>Invisalign, Smile Design & Braces Expert</span>
                          </p>
                        </div>

                        {/* Consultation timings display */}
                        <div className="p-4 bg-blue-50/40 rounded-2xl border border-blue-100/30 space-y-2 font-sans">
                          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-blue-800 flex items-center gap-1.5 pb-1 border-b border-blue-200/30">
                            <Clock className="w-3.5 h-3.5 text-blue-600" />
                            <span>Consultation Timings</span>
                          </p>
                          {orthoGrouped.length > 0 ? (
                            <div className="space-y-3">
                              {orthoGrouped.map((group, idx) => (
                                <div key={idx} className="text-xs sm:text-sm font-bold text-slate-700 flex flex-col md:flex-row md:justify-between items-start gap-1 border-b border-dashed border-blue-100 last:border-0 pb-2.5 last:pb-0">
                                  <span className="text-slate-800 font-extrabold">{group.days}</span>
                                  <div className="flex flex-col gap-1 items-start md:items-end w-full md:w-auto">
                                    {group.sessions.map((sess, sIdx) => (
                                      <span key={sIdx} className="text-blue-700 font-bold">
                                        {sess.session} : {sess.startTime} – {sess.endTime}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs sm:text-sm font-bold text-slate-700 whitespace-pre-line">{doctors[1].timings}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 relative z-10 pt-6 border-t border-slate-100">
                        <button
                          onClick={() => handleBookAppointment('ortho')}
                          className="flex-1 py-3.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-md shadow-teal-600/10 hover:shadow-teal-600/15 transition-all text-center cursor-pointer"
                        >
                          Book Appointment (₹{doctors[1].consultationFee})
                        </button>
                        <button
                          onClick={() => setActiveDoctorDetail(doctors[1])}
                          className="py-3.5 px-6 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-xl transition-all cursor-pointer"
                        >
                          Know Clinical Profile
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              </section>

              {/* ----------------- TICKER MARQUEE ----------------- */}
              <div className="bg-teal-900 py-3 overflow-hidden border-y border-teal-950">
                <div className="flex whitespace-nowrap animate-marquee-slow text-white text-[10px] sm:text-xs font-bold tracking-wider uppercase gap-8">
                  <span>&bull; Invisalign Certified Elite Provider</span>
                  <span>&bull; Comprehensive Stroke Prophylaxis Care</span>
                  <span>&bull; Autoclave Sterile Clinical Environment</span>
                  <span>&bull; Mechanized Endodontics & Root Canals</span>
                  <span>&bull; Digital Smile Scanning Diagnostics</span>
                  <span>&bull; EEG & Cranial Neuropathy Assessments</span>
                  <span>&bull; Invisalign Certified Elite Provider</span>
                  <span>&bull; Comprehensive Stroke Prophylaxis Care</span>
                  <span>&bull; Autoclave Sterile Clinical Environment</span>
                  <span>&bull; Mechanized Endodontics & Root Canals</span>
                </div>
              </div>

              {/* ----------------- 2. ABOUT CLINIC ----------------- */}
              <section className="py-20 bg-white" id="about">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                    
                    {/* Left details (7 cols) */}
                    <div className="lg:col-span-7 space-y-6">
                      <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-800 font-bold text-xs uppercase tracking-widest border border-teal-100">
                        Pristine Infrastructure
                      </span>
                      <h3 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 leading-tight">
                        A Truly World-Class, Highly Sterilized Medical Clinic
                      </h3>
                      
                      <div className="space-y-4 text-slate-500 text-sm leading-relaxed font-medium">
                        <p>
                          At <strong>Elite Neurocare &amp; Orthodontic Centre</strong>, we satisfy high international patient treatment expectations. Located opposite Sadar Government High School in Cooch Behar, we bring together senior medical experience, diagnostic tools, and compassionate post-operative tracking under a single medical layout.
                        </p>
                        <p>
                          Our facility maintains a strict medical sanitation routine. All clinical dental operators are fully autoclaved between appointments, and our diagnostic systems utilize low-radiation digital dental x-rays and modern brain assessment protocols to ensure patient safety.
                        </p>
                      </div>

                      {/* Interactive Metrics */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-4">
                        <div className="space-y-1">
                          <p className="text-3xl font-serif font-bold text-teal-700">100%</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sterilized autoclaves</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-3xl font-serif font-bold text-teal-700">14,000+</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Happy Patients</p>
                        </div>
                        <div className="space-y-1 col-span-2 sm:col-span-1">
                          <p className="text-3xl font-serif font-bold text-teal-700">Direct</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Booking Assistance</p>
                        </div>
                      </div>
                    </div>

                    {/* Right features checklist (5 cols) */}
                    <div className="lg:col-span-5 p-6 sm:p-8 bg-slate-50 border border-slate-100 rounded-3xl space-y-5">
                      <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-5 h-5 text-teal-600" />
                        <span>Why Elite Healthcare?</span>
                      </h4>
                      
                      <div className="space-y-3.5">
                        {[
                          { title: "Dual Co-Equal Leadership", desc: "Expert Neurologist & MDS Orthodontist leading each division." },
                          { title: "Direct Account Settlement", desc: "Separate payments go directly to designated professional ledgers." },
                          { title: "Paperless Prescriptions", desc: "Instant clinical notes, digital logs, and secure WhatsApp archives." },
                          { title: "Zero Wait-Time Bookings", desc: "Patients book specific clinical slot timings and arrive relaxed." }
                        ].map((feat, i) => (
                          <div key={i} className="flex gap-3">
                            <div className="p-1.5 bg-teal-100 text-teal-700 rounded-lg h-max">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </div>
                            <div className="space-y-0.5">
                              <h5 className="text-xs font-bold text-slate-800">{feat.title}</h5>
                              <p className="text-[11px] text-slate-500">{feat.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                  </div>
                </div>
              </section>

              {/* ----------------- 3. SPECIALTIES & SERVICES ----------------- */}
              <section className="py-20 bg-slate-50" id="services">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
                  
                  {/* Header */}
                  <div className="text-center max-w-3xl mx-auto space-y-4">
                    <span className="px-3.5 py-1 rounded-full bg-teal-50 text-teal-800 font-bold text-xs uppercase tracking-widest border border-teal-100">
                      Our Clinical Scope
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 tracking-tight leading-tight">
                      Specialized Neurology &amp; Advanced Smile Orthodontics
                    </h2>
                    <p className="text-slate-500 text-sm leading-relaxed max-w-xl mx-auto font-medium">
                      Select a service to request customized clinical treatments directly with our certified professionals.
                    </p>
                  </div>

                  {/* TWO Independent services panels */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    
                    {/* Panel Left: Neurology Specialties */}
                    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                      <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                        <div>
                          <h3 className="text-xl font-serif font-bold text-slate-800">Neurology Department</h3>
                          <p className="text-[10px] text-teal-600 font-bold uppercase tracking-wider mt-0.5">Directed by Dr. Rajib Dutta</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-md bg-teal-50 text-teal-800 font-bold text-[9px] uppercase tracking-wider">
                          DM Neurology Specialty
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {neuroServices.map(srv => (
                          <div 
                            key={srv.id} 
                            className="p-4 rounded-2xl border border-slate-100 hover:border-teal-300 hover:bg-teal-50/20 transition-all space-y-1"
                          >
                            <h4 className="text-xs font-bold text-slate-800">{srv.name}</h4>
                            <p className="text-[11px] text-slate-400 leading-relaxed font-medium">{srv.desc}</p>
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={() => handleBookAppointment('neuro')}
                        className="w-full py-3 border-2 border-teal-600 text-teal-700 hover:bg-teal-600 hover:text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Request Neurology Appointment</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Panel Right: Orthodontics Specialties */}
                    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                      <div className="flex justify-between items-center pb-4 border-b border-slate-100">
                        <div>
                          <h3 className="text-xl font-serif font-bold text-slate-800">Orthodontic Division</h3>
                          <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider mt-0.5">Directed by Dr. Swatilekha Roy Sarkar</p>
                        </div>
                        <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 font-bold text-[9px] uppercase tracking-wider">
                          MDS Cosmetic Smile Design
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {orthoServices.map(srv => (
                          <div 
                            key={srv.id} 
                            className="p-4 rounded-2xl border border-slate-100 hover:border-blue-300 hover:bg-blue-50/20 transition-all space-y-1"
                          >
                            <h4 className="text-xs font-bold text-slate-800">{srv.name}</h4>
                            <p className="text-[11px] text-slate-400 leading-relaxed font-medium">{srv.desc}</p>
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={() => handleBookAppointment('ortho')}
                        className="w-full py-3 border-2 border-blue-600 text-blue-700 hover:bg-blue-600 hover:text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Request Orthodontics Appointment</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                  </div>
                </div>
              </section>

              {/* ----------------- 4. GALLERY INFRASTRUCTURE ----------------- */}
              <GallerySection />

              {/* ----------------- 5. TESTIMONIALS & REVIEWS ----------------- */}
              <section className="py-20 bg-white" id="testimonials">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
                  
                  {/* Header */}
                  <div className="text-center max-w-3xl mx-auto space-y-4">
                    <span className="px-3.5 py-1 rounded-full bg-teal-50 text-teal-800 font-bold text-xs uppercase tracking-widest border border-teal-100">
                      Verified Patients
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 tracking-tight leading-tight">
                      Stories of Authentic Healing
                    </h2>
                    <p className="text-slate-500 text-sm leading-relaxed max-w-xl mx-auto font-medium">
                      Read testimonials from registered patient graduates who have recovered from chronic migraines or successfully transformed their smiles.
                    </p>
                  </div>

                  {/* Two Columns Grid for side-by-side on desktop, stacked on mobile */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14">
                    
                    {/* Left Column: Neurology */}
                    <div className="space-y-6 flex flex-col justify-between">
                      <div className="space-y-6">
                        {/* Header & Arrow controls */}
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                          <div>
                            <h3 className="text-lg font-serif font-bold text-slate-900">Neurology Testimonials</h3>
                            <p className="text-xs text-teal-600 font-bold uppercase tracking-wider mt-0.5">Reviews for Dr. Rajib Dutta</p>
                          </div>
                          <div className="flex gap-1.5">
                            <button 
                              onClick={() => setNeuroPage(0)}
                              disabled={neuroPage === 0}
                              className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                              aria-label="Previous neurology reviews"
                            >
                              <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                            </button>
                            <button 
                              onClick={() => setNeuroPage(1)}
                              disabled={neuroPage === 1}
                              className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                              aria-label="Next neurology reviews"
                            >
                              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                            </button>
                          </div>
                        </div>

                        {/* Slide container */}
                        <div className="relative overflow-hidden min-h-[340px]">
                          <AnimatePresence mode="wait">
                            <motion.div
                              key={neuroPage}
                              initial={{ opacity: 0, x: neuroPage === 0 ? -15 : 15 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: neuroPage === 0 ? 15 : -15 }}
                              transition={{ duration: 0.3, ease: "easeInOut" }}
                              className="space-y-5"
                            >
                              {NEURO_TESTIMONIALS_STATIC.slice(neuroPage * 2, (neuroPage + 1) * 2).map((t) => (
                                <div key={t.id} className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-4 relative flex flex-col justify-between shadow-sm transition-all duration-300 hover:shadow-md hover:border-slate-200/50">
                                  <div className="space-y-3">
                                    <div className="flex gap-1">
                                      {[...Array(t.rating)].map((_, i) => (
                                        <span key={i} className="text-amber-500 text-sm">&#9733;</span>
                                      ))}
                                    </div>
                                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed italic font-medium">
                                      "{t.text}"
                                    </p>
                                  </div>
                                  <div className="pt-3 border-t border-slate-200/40 flex justify-between items-center text-[11px] text-slate-400">
                                    <div>
                                      <p className="font-bold text-slate-800">{t.name}</p>
                                      <p className="text-[10px] mt-0.5 uppercase tracking-wider font-semibold text-slate-400">Verified Patient</p>
                                    </div>
                                    <span>{t.date}</span>
                                  </div>
                                </div>
                              ))}
                            </motion.div>
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Orthodontics */}
                    <div className="space-y-6 flex flex-col justify-between">
                      <div className="space-y-6">
                        {/* Header & Arrow controls */}
                        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                          <div>
                            <h3 className="text-lg font-serif font-bold text-slate-900">Orthodontic Testimonials</h3>
                            <p className="text-xs text-teal-600 font-bold uppercase tracking-wider mt-0.5">Reviews for Dr. Swatilekha Roy Sarkar</p>
                          </div>
                          <div className="flex gap-1.5">
                            <button 
                              onClick={() => setOrthoPage(0)}
                              disabled={orthoPage === 0}
                              className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                              aria-label="Previous orthodontic reviews"
                            >
                              <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                            </button>
                            <button 
                              onClick={() => setOrthoPage(1)}
                              disabled={orthoPage === 1}
                              className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                              aria-label="Next orthodontic reviews"
                            >
                              <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                            </button>
                          </div>
                        </div>

                        {/* Slide container */}
                        <div className="relative overflow-hidden min-h-[340px]">
                          <AnimatePresence mode="wait">
                            <motion.div
                              key={orthoPage}
                              initial={{ opacity: 0, x: orthoPage === 0 ? -15 : 15 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: orthoPage === 0 ? 15 : -15 }}
                              transition={{ duration: 0.3, ease: "easeInOut" }}
                              className="space-y-5"
                            >
                              {ORTHO_TESTIMONIALS_STATIC.slice(orthoPage * 2, (orthoPage + 1) * 2).map((t) => (
                                <div key={t.id} className="p-6 bg-slate-50 border border-slate-100 rounded-3xl space-y-4 relative flex flex-col justify-between shadow-sm transition-all duration-300 hover:shadow-md hover:border-slate-200/50">
                                  <div className="space-y-3">
                                    <div className="flex gap-1">
                                      {[...Array(t.rating)].map((_, i) => (
                                        <span key={i} className="text-amber-500 text-sm">&#9733;</span>
                                      ))}
                                    </div>
                                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed italic font-medium">
                                      "{t.text}"
                                    </p>
                                  </div>
                                  <div className="pt-3 border-t border-slate-200/40 flex justify-between items-center text-[11px] text-slate-400">
                                    <div>
                                      <p className="font-bold text-slate-800">{t.name}</p>
                                      <p className="text-[10px] mt-0.5 uppercase tracking-wider font-semibold text-slate-400">Verified Patient</p>
                                    </div>
                                    <span>{t.date}</span>
                                  </div>
                                </div>
                              ))}
                            </motion.div>
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </section>

              {/* ----------------- 7. BLOGSECTION ----------------- */}
              <BlogSection />

              {/* ----------------- 8. FAQ COLLAPSIBLE ACCORDIONS ----------------- */}
              <section className="py-20 bg-slate-50 border-t border-slate-100">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                  <div className="text-center space-y-2">
                    <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-800 font-bold text-xs uppercase tracking-widest">
                      Help Center
                    </span>
                    <h3 className="text-2xl font-serif font-bold text-slate-900">Frequently Asked Questions</h3>
                  </div>

                  <div className="space-y-4">
                    {FAQS.map((faq, i) => (
                      <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm space-y-2">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-start gap-2">
                          <span className="text-teal-600">Q.</span>
                          <span>{faq.q}</span>
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed font-semibold pl-4">
                          {faq.a}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* ----------------- 9. CONTACT MAPS SECTION ----------------- */}
              <ContactSection />

            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* ----------------- FLOATING DOCTOR PROFILE VIEW ----------------- */}
      <AnimatePresence>
        {activeDoctorDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100"
            >
              <div className="relative h-44 bg-gradient-to-tr from-teal-800 to-slate-900 flex items-center p-6 sm:p-8 text-white">
                <button 
                  onClick={() => setActiveDoctorDetail(null)}
                  className="absolute top-4 right-4 p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="space-y-1">
                  <span className="px-2.5 py-0.5 bg-teal-600 text-[9px] font-bold uppercase tracking-widest rounded-md border border-teal-500">
                    {activeDoctorDetail.id === 'neuro' ? 'Neurologist' : 'Orthodontist'}
                  </span>
                  <h3 className="text-2xl font-serif font-bold">{activeDoctorDetail.name}</h3>
                  <p className="text-xs text-teal-300 font-medium">{activeDoctorDetail.specialization}</p>
                </div>
              </div>

              <div className="p-6 sm:p-8 overflow-y-auto max-h-[50vh] space-y-6 text-xs">
                {/* Specs list */}
                <div className="grid grid-cols-2 gap-4 text-slate-500 border-b border-slate-100 pb-4">
                  <div>
                    <span className="font-bold text-slate-400">Qualification:</span>
                    <p className="text-slate-800 font-bold mt-0.5">{activeDoctorDetail.degrees.join(', ')}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-400">Experience:</span>
                    <p className="text-slate-800 font-bold mt-0.5">{activeDoctorDetail.experience}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-400">Consultation Fee:</span>
                    <p className="text-teal-700 font-bold mt-0.5">₹{activeDoctorDetail.consultationFee}.00</p>
                  </div>
                </div>

                {/* Achievements */}
                <div className="space-y-2">
                  <h4 className="font-serif font-bold text-slate-800 text-sm">Key Career Achievements</h4>
                  <ul className="list-disc list-inside space-y-1.5 text-slate-500 font-semibold leading-relaxed">
                    {activeDoctorDetail.achievements.map((ach, i) => (
                      <li key={i}>{ach}</li>
                    ))}
                  </ul>
                </div>

                {/* Memberships & Awards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-2">
                    <h4 className="font-serif font-bold text-slate-800 text-sm">Professional Memberships</h4>
                    <ul className="space-y-1.5 text-slate-500 font-semibold">
                      {activeDoctorDetail.memberships.map((m, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-teal-600 stroke-[3]" />
                          <span>{m}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-serif font-bold text-slate-800 text-sm">Clinical Awards</h4>
                    <ul className="space-y-1.5 text-slate-500 font-semibold">
                      {activeDoctorDetail.awards.map((a, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-teal-600" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                <span className="text-[10px] text-slate-400 font-bold whitespace-pre-line">
                  {`Timings:\n${activeDoctorDetail.timings}`}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveDoctorDetail(null)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      const id = activeDoctorDetail.id;
                      setActiveDoctorDetail(null);
                      handleBookAppointment(id);
                    }}
                    className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-md transition-all cursor-pointer"
                  >
                    Book Slot
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ----------------- BOOKING SCHEDULER WIZARD IF OPEN ----------------- */}
      <AnimatePresence>
        {bookingWizardOpen && (
          <BookingWizard 
            initialDoctorId={selectedDoctorId}
            doctors={doctors}
            onClose={() => setBookingWizardOpen(false)}
            onSuccess={(id) => {
              // Custom trigger on success
            }}
          />
        )}
      </AnimatePresence>

      {/* ----------------- FOOTER ----------------- */}
      <footer className="bg-slate-900 text-slate-400 py-16 border-t border-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-10">
          
          <div className="space-y-4">
            <h4 className="font-serif font-bold text-white text-lg flex items-center gap-2">
              <img 
                src="https://raw.githubusercontent.com/karsan6854-cpu/Pic/21d226b33366ee4dae391367449eba55de23dfb7/elite-neurocare-favicon.png" 
                alt="Elite Neurocare Logo" 
                className="w-7 h-7 object-contain bg-white/10 rounded-lg p-1" 
                referrerPolicy="no-referrer"
              />
              <span>Elite Neurocare</span>
            </h4>
            <p className="text-xs leading-relaxed max-w-sm">
              Providing modern specialized neurology prophylaxis and certified MDS orthodontics alignment inside West Bengal.
            </p>
            <div className="pt-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              Opposite Sadar Govt. High School
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px]">Specialty Clinics</h5>
            <ul className="space-y-2">
              <li><a href="#services" className="hover:text-teal-400 transition-colors">Stroke &amp; Epilepsy Prophylaxis</a></li>
              <li><a href="#services" className="hover:text-teal-400 transition-colors">Chronic Migraine Management</a></li>
              <li><a href="#services" className="hover:text-teal-400 transition-colors">Invisalign clear aligners</a></li>
              <li><a href="#services" className="hover:text-teal-400 transition-colors">Single Sitting Root Canals</a></li>
            </ul>
          </div>

          <div className="space-y-3 text-xs">
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px]">Quick Navigations</h5>
            <ul className="space-y-2">
              <li><a href="#about" className="hover:text-teal-400 transition-colors">About Clinic</a></li>
              <li><a href="#doctors" className="hover:text-teal-400 transition-colors">Our Specialists</a></li>
              <li><a href="#gallery" className="hover:text-teal-400 transition-colors">Clinical Gallery</a></li>
              <li><a href="#blog" className="hover:text-teal-400 transition-colors">Health Knowledge Blog</a></li>
            </ul>
          </div>

          <div className="space-y-3 text-xs">
            <h5 className="font-bold text-white uppercase tracking-wider text-[11px]">Direct Support</h5>
            <ul className="space-y-2">
              <li className="flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-teal-400" />
                <span>Enquiries: {CLINIC_INFO.phoneDisplay}</span>
              </li>
              <li className="flex items-center gap-1.5 text-slate-300">
                <Phone className="w-4 h-4 text-teal-400" />
                <span>Booking Number: {CLINIC_INFO.phoneDisplay}</span>
              </li>
            </ul>
          </div>

        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-800 mt-12 pt-6 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-500 gap-4">
          <p>&copy; {new Date().getFullYear()} Elite Neurocare &amp; Orthodontic Centre. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#privacy" className="hover:underline">Privacy Policy</a>
            <a href="#terms" className="hover:underline">Terms of Service</a>
            <a href="#sitemap" className="hover:underline">Sitemap</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
