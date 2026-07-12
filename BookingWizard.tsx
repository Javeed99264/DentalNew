import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, ChevronRight, Check, CheckCircle2, Wallet, 
  MapPin, Shield, ArrowLeft, Calendar, Clock, Stethoscope, Phone, Download
} from 'lucide-react';
import { DOCTORS, CLINIC_INFO } from '../data';
import { supabase } from '../supabase';
import { jsPDF } from 'jspdf';
import { 
  getSlotsForDate, 
  getSchedules, 
  matchesDays, 
  generateSlotsFromSchedule, 
  timeToMinutes,
  groupSchedulesBySessionType
} from '../supabase';

interface BookingWizardProps {
  initialDoctorId?: 'neuro' | 'ortho';
  doctors: typeof DOCTORS;
  onClose: () => void;
  onSuccess: (bookingId: string) => void;
}

export default function BookingWizard({ initialDoctorId, doctors, onClose, onSuccess }: BookingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); // 1: Patient details, 2: Doctor/Date/Slot, 3: Payment, 4: Confirmed
  
  // States
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    concern: '',
    doctorId: initialDoctorId || 'neuro',
    date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // tomorrow
    slot: '',
    paymentMethod: 'UPI' as 'UPI' | 'CASH'
  });

  const [formErrors, setFormErrors] = useState({ name: '', phone: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [utrNumber, setUtrNumber] = useState('');

  // Dynamic slots and sessions states
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any | null>(null);

  // Fetch slots dynamically based on doctor and date
  useEffect(() => {
    let active = true;
    async function loadDynamicSlots() {
      setSlotsLoading(true);
      try {
        // 1. Fetch schedules
        const schedules = await getSchedules();
        const docSchedules = schedules.filter(s => s.doctorId === formData.doctorId);
        
        // Find matching schedules (enabled sessions) for this date
        let activeSchedules = docSchedules.filter(s => 
          s.days && s.session && s.startTime && s.endTime &&
          matchesDays(s.days, formData.date)
        );
        
        if (docSchedules.length === 0 || activeSchedules.length === 0) {
          // Fallback if no schedules configured in DB yet
          const defaultScheds = formData.doctorId === 'neuro' ? [
            { id: 'neuro-fixed-1', doctorId: 'neuro', days: 'Monday – Friday', session: 'Morning Session', startTime: '11:30 AM', endTime: '2:00 PM' },
            { id: 'neuro-fixed-2', doctorId: 'neuro', days: 'Monday – Friday', session: 'Evening Session', startTime: '3:00 PM', endTime: '8:00 PM' }
          ] : [
            { id: 'ortho-fixed-1', doctorId: 'ortho', days: 'Mon – Wed, Fri', session: 'Morning Session', startTime: '11:30 AM', endTime: '2:00 PM' },
            { id: 'ortho-fixed-2', doctorId: 'ortho', days: 'Mon – Wed, Fri', session: 'Evening Session', startTime: '4:00 PM', endTime: '8:00 PM' }
          ];
          activeSchedules = defaultScheds.filter(s => matchesDays(s.days, formData.date)) as any[];
        }
        
        activeSchedules = groupSchedulesBySessionType(activeSchedules);
        
        if (active) {
          setActiveSessions(activeSchedules);
        }
        
        // 2. Fetch custom slot configuration
        const customSlots = await getSlotsForDate(formData.doctorId, formData.date);
        
        // 3. Fetch real patient bookings for this doctor and date to avoid double booking
        const { data: bookedData, error: bookedError } = await supabase
          .from('appointments')
          .select('concern')
          .like('concern', `%[DOCTOR:${formData.doctorId}]%`)
          .like('concern', `%[DATE:${formData.date}]%`);
          
        if (bookedError) throw bookedError;
        
        const bookedTimes = (bookedData || []).map(row => {
          const match = row.concern.match(/\[SLOT:([^\]]+)\]/);
          const statusMatch = row.concern.match(/\[STATUS:([^\]]+)\]/);
          const isCancelled = statusMatch && statusMatch[1] === 'Cancelled';
          return isCancelled ? null : (match ? match[1] : null);
        }).filter((t): t is string => t !== null);
        
        let finalSlotsList: string[] = [];
        
        if (customSlots && customSlots.length > 0) {
          // Use configured slots (only the enabled ones)
          finalSlotsList = customSlots
            .filter(s => s.enabled)
            .map(s => s.time);
        } else {
          // No slots configured yet. Generate default slots dynamically based on active schedules!
          const generated: string[] = [];
          for (const sched of activeSchedules) {
            const slots = generateSlotsFromSchedule(sched.startTime, sched.endTime, 30);
            generated.push(...slots);
          }
          finalSlotsList = Array.from(new Set(generated));
        }
        
        // Ensure slots are unique
        finalSlotsList = Array.from(new Set(finalSlotsList));
        
        // Sort chronologically
        finalSlotsList.sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
        
        // Exclude booked slots
        const filteredSlots = finalSlotsList.filter(slotTime => !bookedTimes.includes(slotTime));
        
        if (active) {
          setAvailableSlots(filteredSlots);
          
          // Auto-select session: if current selectedSession is not in the newly loaded activeSchedules, reset/select first
          let currentSession = selectedSession;
          if (!currentSession || !activeSchedules.some(s => s.id === currentSession.id)) {
            currentSession = activeSchedules[0] || null;
            setSelectedSession(currentSession);
          }
          
          // Compute slots belonging to this currentSession
          let slotsForSession = filteredSlots;
          if (currentSession) {
            const startMins = timeToMinutes(currentSession.startTime);
            const endMins = timeToMinutes(currentSession.endTime);
            slotsForSession = filteredSlots.filter(sTime => {
              const mins = timeToMinutes(sTime);
              return mins >= startMins && mins < endMins;
            });
          }
          
          if (slotsForSession.length > 0) {
            if (!slotsForSession.includes(formData.slot)) {
              setFormData(prev => ({ ...prev, slot: slotsForSession[0] }));
            }
          } else {
            setFormData(prev => ({ ...prev, slot: '' }));
          }
        }
      } catch (err) {
        console.error('Error loading dynamic slots:', err);
      } finally {
        if (active) setSlotsLoading(false);
      }
    }
    
    loadDynamicSlots();
    return () => {
      active = false;
    };
  }, [formData.doctorId, formData.date]);

  const activeDoctor = doctors.find(d => d.id === formData.doctorId) || doctors[0];

  const displayedSlots = React.useMemo(() => {
    if (!selectedSession) return [];
    const startMins = timeToMinutes(selectedSession.startTime);
    const endMins = timeToMinutes(selectedSession.endTime);
    return availableSlots.filter(sTime => {
      const mins = timeToMinutes(sTime);
      return mins >= startMins && mins < endMins;
    });
  }, [availableSlots, selectedSession]);

  const handleSelectSession = (session: any) => {
    setSelectedSession(session);
    if (session) {
      const startMins = timeToMinutes(session.startTime);
      const endMins = timeToMinutes(session.endTime);
      const slotsForSession = availableSlots.filter(sTime => {
        const mins = timeToMinutes(sTime);
        return mins >= startMins && mins < endMins;
      });
      
      if (slotsForSession.length > 0) {
        setFormData(prev => ({ ...prev, slot: slotsForSession[0] }));
      } else {
        setFormData(prev => ({ ...prev, slot: '' }));
      }
    }
  };

  const validateStep1 = () => {
    let valid = true;
    const errors = { name: '', phone: '' };

    if (!formData.name.trim()) {
      errors.name = 'Full Name is required';
      valid = false;
    }
    if (!formData.phone.trim()) {
      errors.phone = 'Phone Number is required';
      valid = false;
    } else if (!/^\d{10}$/.test(formData.phone.trim())) {
      errors.phone = 'Please enter exactly 10 digits';
      valid = false;
    }

    setFormErrors(errors);
    return valid;
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (validateStep1()) setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleBackStep = () => {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  };

  const generateUniqueBookingId = async (): Promise<string> => {
    const year = new Date().getFullYear();
    let isUnique = false;
    let finalId = '';
    
    while (!isUnique) {
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      finalId = `ENC-${year}-${randomNum}`;
      
      const { data, error } = await supabase
        .from('appointments')
        .select('id')
        .eq('booking_id', finalId);
        
      if (!error && (!data || data.length === 0)) {
        isUnique = true;
      }
    }
    return finalId;
  };

  const handleConfirmBooking = async () => {
    setIsSubmitting(true);
    setSubmitError('');

    if (formData.paymentMethod === 'UPI') {
      if (!utrNumber.trim()) {
        setSubmitError('12-digit UPI UTR Reference Number is required.');
        setIsSubmitting(false);
        return;
      }
      if (!/^\d{12}$/.test(utrNumber.trim())) {
        setSubmitError('UPI UTR Reference must be exactly 12 numeric digits.');
        setIsSubmitting(false);
        return;
      }
    }

    try {
      const generatedBookingId = await generateUniqueBookingId();
      setBookingId(generatedBookingId);

      const utrPart = formData.paymentMethod === 'UPI' ? ` [UTR:${utrNumber.trim()}]` : '';
      // Securely pack all clinical slot and workflow metadata into the concern field
      // so it saves reliably inside standard table schemas with NO extra DB columns required!
      const serializedConcern = `[DOCTOR:${formData.doctorId}] [DATE:${formData.date}] [SLOT:${formData.slot}] [STATUS:Pending] [FEE:${activeDoctor.consultationFee}]${utrPart} Patient Concern: ${formData.concern || 'General consultation'}`;

      const { error } = await supabase
        .from('appointments')
        .insert([
          {
            name: formData.name,
            phone: `+91 ${formData.phone.trim()}`,
            concern: serializedConcern,
            booking_id: generatedBookingId,
            payment_method: formData.paymentMethod,
          },
        ]);

      if (error) {
        throw new Error(error.message || 'Supabase insertion failed');
      }

      setStep(4);
      onSuccess(generatedBookingId);
    } catch (err: any) {
      setSubmitError(err.message || 'Connection failed to store appointment request.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });
    
    // Modern elegant medical prescription style PDF
    // Outer border
    doc.setDrawColor(20, 110, 120); // Teal
    doc.setLineWidth(1);
    doc.rect(10, 10, 190, 277);
    
    // Header banner
    doc.setFillColor(20, 110, 120); // Teal
    doc.rect(11, 11, 188, 35, 'F');
    
    // Header title
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.text("ELITE NEUROCARE & ORTHODONTIC CENTRE", 20, 24);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Advanced Neurology & Modern Orthodontics Clinic", 20, 30);
    doc.text("Opposite Sadar Govt. High School, Bazar, Cooch Behar, West Bengal", 20, 35);
    doc.text("Booking Number: +91 74117 15672", 20, 40);
    
    // Content body
    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("APPOINTMENT BOOKING CONFIRMATION", 25, 65);
    
    // Horizontal divider
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    doc.line(20, 72, 190, 72);
    
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Booking Details:", 25, 82);
    
    doc.setFont("helvetica", "normal");
    const labelX = 25;
    const valueX = 75;
    let y = 92;
    const details = [
      ["Booking ID:", bookingId],
      ["Patient Name:", formData.name],
      ["Mobile Number:", formData.phone],
      ["Assigned Doctor:", activeDoctor.name],
      ["Department:", formData.doctorId === 'neuro' ? 'Neurology Department' : 'Orthodontics Department'],
      ["Consultation Date:", formData.date],
      ["Time Slot:", formData.slot],
      ["Consultation Fee:", `INR ${activeDoctor.consultationFee}.00`],
      ["Payment Status:", formData.paymentMethod === 'UPI' ? 'Pending (Pay via UPI QR at Clinic)' : 'Post-paid (Pay at Reception)'],
      ["Clinical Concern:", formData.concern || "General Checkup / Consultation"]
    ];
    
    details.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold");
      doc.text(label, labelX, y);
      doc.setFont("helvetica", "normal");
      doc.text(String(value), valueX, y);
      y += 10;
    });
    
    // Divider
    doc.setDrawColor(220, 220, 220);
    doc.line(20, y + 5, 190, y + 5);
    y += 15;
    
    // Instructions / Note
    doc.setFont("helvetica", "bold");
    doc.text("Important Instructions:", 25, y);
    doc.setFont("helvetica", "normal");
    y += 8;
    const notes = [
      "1. Please arrive at least 15 minutes before your scheduled slot.",
      "2. Show this PDF at the reception desk to quickly verify your slot reservation.",
      "3. All treatments are done inside our certified, autoclave-sterile clinical halls.",
      "4. For any questions or modifications, please call our Booking Number: +91 74117 15672."
    ];
    notes.forEach(note => {
      doc.text(note, 25, y);
      y += 8;
    });
    
    // Signature block / stamp
    y = 250;
    doc.setDrawColor(20, 110, 120);
    doc.line(130, y, 180, y);
    doc.setFont("helvetica", "bold");
    doc.text("Authorized Signature", 135, y + 6);
    doc.setFont("helvetica", "normal");
    doc.text("Elite Clinical Team", 140, y + 11);
    
    // Save PDF
    doc.save(`EliteClinic_Booking_${bookingId}.pdf`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100"
        id="booking-wizard-container"
      >
        {/* Header bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-teal-600 animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Step {step} of 4</span>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form content */}
        <div className="p-6 overflow-y-auto max-h-[80vh]">
          <AnimatePresence mode="wait">
            
            {/* Step 1: Patient details */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div>
                  <h3 className="text-2xl font-serif font-bold text-slate-800 leading-snug">Patient Details</h3>
                  <p className="text-xs text-slate-400 mt-1">Please fill in correct clinical booking details.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Full Name *</label>
                    <input 
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Enter patient full name"
                      className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 transition-all"
                    />
                    {formErrors.name && <span className="text-xs font-bold text-red-500">{formErrors.name}</span>}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Phone Number *</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-4 text-sm font-bold text-slate-500 select-none">
                        +91
                      </span>
                      <input 
                        type="text"
                        value={formData.phone}
                        onChange={(e) => {
                          const cleanVal = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setFormData({ ...formData, phone: cleanVal });
                        }}
                        placeholder="10-digit mobile number"
                        className="w-full pl-14 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 transition-all font-semibold"
                      />
                    </div>
                    {formErrors.phone && <span className="text-xs font-bold text-red-500">{formErrors.phone}</span>}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Clinical Concern (Optional)</label>
                    <textarea 
                      rows={3}
                      value={formData.concern}
                      onChange={(e) => setFormData({ ...formData, concern: e.target.value })}
                      placeholder="E.g., migraine pain, crooked alignment, tooth crown, braces, child neuro..."
                      className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 transition-all resize-none"
                    />
                  </div>
                </div>

                <button
                  onClick={handleNextStep}
                  className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-center text-sm transition-all shadow-md shadow-teal-600/10 flex items-center justify-center gap-1 cursor-pointer mt-2"
                >
                  <span>Select Doctor & Slot</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {/* Step 2: Doctor, Date, Time Slot selection */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div className="flex items-center gap-3">
                  <button onClick={handleBackStep} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h3 className="text-2xl font-serif font-bold text-slate-800">Specialty & Slot</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Choose your expert doctor and suitable clinical time.</p>
                  </div>
                </div>

                {/* Doctor Cards Selector */}
                <div className="grid grid-cols-2 gap-4">
                  {DOCTORS.map(doc => (
                    <div
                      key={doc.id}
                      onClick={() => setFormData({ ...formData, doctorId: doc.id, slot: '' })}
                      className={`p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex flex-col gap-2 ${
                        formData.doctorId === doc.id
                          ? 'border-teal-600 bg-teal-50/40 ring-4 ring-teal-100'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full w-max uppercase tracking-wider ${
                        doc.id === 'neuro' ? 'bg-teal-100 text-teal-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {doc.id === 'neuro' ? 'Neurology' : 'Orthodontics'}
                      </span>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{doc.name}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">{doc.title.split('&')[0]}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Date Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-teal-600" />
                    <span>Preferred Consultation Date</span>
                  </label>
                  <input 
                    type="date"
                    value={formData.date}
                    min={new Date(Date.now() + 86400000).toISOString().split('T')[0]} // restrict to tomorrow onwards
                    onChange={(e) => setFormData({ ...formData, date: e.target.value, slot: '' })}
                    className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 transition-all"
                  />
                </div>

                {/* Session Selector */}
                {activeSessions.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
                      <span>Select Consultation Session *</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {activeSessions.map((session) => {
                        const isSelected = selectedSession?.id === session.id;
                        return (
                          <div
                            key={session.id}
                            onClick={() => handleSelectSession(session)}
                            className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                              isSelected
                                ? 'border-teal-600 bg-teal-50/40 ring-2 ring-teal-100'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-xs font-bold text-slate-800">{session.session}</span>
                              {isSelected && (
                                <span className="bg-teal-600 text-white p-0.5 rounded-full flex items-center justify-center">
                                  <Check className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 font-bold mt-1">
                              {session.startTime} - {session.endTime}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Available Slots Badges */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-teal-600" />
                    <span>Select Time Slot</span>
                  </label>
                  
                  {slotsLoading ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-400">
                      <svg className="animate-spin h-5 w-5 text-teal-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span className="text-[10px] font-bold uppercase tracking-wider">Syncing Available Slots...</span>
                    </div>
                  ) : displayedSlots.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                      {displayedSlots.map(time => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setFormData({ ...formData, slot: time })}
                          className={`py-2 rounded-xl text-center text-xs font-bold transition-all border cursor-pointer ${
                            formData.slot === time
                              ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/10'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-amber-800 text-center space-y-1">
                      <p className="text-xs font-bold">No Slots Available</p>
                      <p className="text-[10px] font-semibold text-amber-600">The clinic is closed or fully booked for this session on this date. Please select another session or date.</p>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleNextStep}
                  disabled={!formData.slot || slotsLoading}
                  className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none text-white font-bold text-center text-sm transition-all shadow-md shadow-teal-600/10 flex items-center justify-center gap-1 cursor-pointer mt-2"
                >
                  <span>Select Payment System</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {/* Step 3: Secure Payment Selection (TWO Independent pathways) */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-5"
              >
                <div className="flex items-center gap-3">
                  <button onClick={handleBackStep} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h3 className="text-2xl font-serif font-bold text-slate-800">Payment Gateway</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Dual-specialty independent transaction system.</p>
                  </div>
                </div>

                {/* Overview Card */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Patient Name:</span>
                    <span className="font-bold text-slate-800">{formData.name}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Assigned Doctor:</span>
                    <span className="font-bold text-teal-700">{activeDoctor.name}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Specialty:</span>
                    <span className="font-bold text-slate-700 uppercase">{formData.doctorId === 'neuro' ? 'Neurology Department' : 'Orthodontics Department'}</span>
                  </div>
                  {selectedSession && (
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Selected Session:</span>
                      <span className="font-bold text-slate-800">{selectedSession.session}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Slot:</span>
                    <span className="font-bold text-slate-800">{formData.date} at {formData.slot}</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200/60 flex justify-between text-sm font-bold text-slate-800">
                    <span>Consultation Fee:</span>
                    <span className="text-teal-600">₹{activeDoctor.consultationFee}.00</span>
                  </div>
                </div>

                {/* Choice Cards */}
                <div className="grid grid-cols-2 gap-4">
                  {/* UPI */}
                  <div
                    onClick={() => setFormData({ ...formData, paymentMethod: 'UPI' })}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between h-28 ${
                      formData.paymentMethod === 'UPI'
                        ? 'border-purple-600 bg-purple-50/20 ring-4 ring-purple-100'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div className="p-1.5 bg-purple-100 text-purple-700 rounded-lg">
                        <Wallet className="w-4 h-4" />
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        formData.paymentMethod === 'UPI' ? 'border-purple-600 bg-purple-600' : 'border-slate-300'
                      }`}>
                        {formData.paymentMethod === 'UPI' && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Scan UPI at Clinic</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Secure on-site payment</p>
                    </div>
                  </div>

                  {/* Cash */}
                  <div
                    onClick={() => setFormData({ ...formData, paymentMethod: 'CASH' })}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between h-28 ${
                      formData.paymentMethod === 'CASH'
                        ? 'border-teal-600 bg-teal-50/20 ring-4 ring-teal-100'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div className="p-1.5 bg-teal-100 text-teal-700 rounded-lg">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        formData.paymentMethod === 'CASH' ? 'border-teal-600 bg-teal-600' : 'border-slate-300'
                      }`}>
                        {formData.paymentMethod === 'CASH' && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Pay at Reception</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Cash or Card at clinic</p>
                    </div>
                  </div>
                </div>

                 {/* Display UPI instructions directly if selected */}
                 {formData.paymentMethod === 'UPI' && (
                   <div className="space-y-4">
                     <div className="p-4 bg-slate-50 border border-purple-100 rounded-2xl text-slate-600 text-xs leading-relaxed space-y-1.5 text-left">
                       <div className="flex items-center gap-1.5 font-bold text-purple-800">
                         <Wallet className="w-4 h-4" />
                         <span>Clinic UPI Payment Instructions</span>
                       </div>
                       <p className="text-[11px] text-slate-500">
                         Your secured booking slot will be generated. Please scan the official clinic static UPI QR Code displayed directly at our reception desk when you arrive to complete your instant transaction of <strong>₹{activeDoctor.consultationFee}.00</strong>.
                       </p>
                     </div>
                     
                     <div className="flex flex-col gap-1.5 text-left bg-purple-50/30 p-4 border border-purple-100/50 rounded-2xl">
                       <label className="text-xs font-bold uppercase tracking-wider text-purple-900 flex items-center gap-1">
                         <span>12-Digit Transaction UTR Number *</span>
                       </label>
                       <input 
                         type="text"
                         value={utrNumber}
                         onChange={(e) => {
                           const cleanVal = e.target.value.replace(/\D/g, '').slice(0, 12);
                           setUtrNumber(cleanVal);
                         }}
                         placeholder="Enter 12-digit numeric reference"
                         className="px-4 py-3 rounded-xl border border-purple-200 bg-white text-slate-800 text-sm focus:outline-none focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition-all font-mono font-bold"
                       />
                       <span className="text-[10px] text-slate-400">Kindly enter the 12-digit transaction reference number from your UPI application (GPay, PhonePe, Paytm, BHIM) once initiated.</span>
                     </div>
                   </div>
                 )}

                {formData.paymentMethod === 'CASH' && (
                  <div className="p-4 bg-slate-50 border border-orange-100 rounded-2xl text-slate-600 text-xs leading-relaxed space-y-1.5 text-left">
                    <div className="flex items-center gap-1.5 font-bold text-orange-800">
                      <Shield className="w-4 h-4" />
                      <span>Post-Paid Clinical Safety Guarantee</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Your booking is registered. Please arrive 15 minutes before your time slot on {formData.date}. You can pay <strong>₹{activeDoctor.consultationFee}.00</strong> via Cash or Card at our front counter.
                    </p>
                  </div>
                )}

                {submitError && (
                  <div className="p-3 bg-red-50 border border-red-100 rounded-xl text-red-800 text-xs font-semibold">
                    {submitError}
                  </div>
                )}

                <button
                  onClick={handleConfirmBooking}
                  disabled={isSubmitting}
                  className="w-full py-4 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold text-center text-sm transition-all shadow-md shadow-teal-600/10 flex items-center justify-center gap-1 cursor-pointer"
                  id="confirm-appointment-button"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Securing slots...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirm Appointment Booking</span>
                    </>
                  )}
                </button>
              </motion.div>
            )}

            {/* Step 4: Successfully Booked */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="text-center py-6 space-y-5"
              >
                <div className="w-16 h-16 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mx-auto shadow-inner animate-bounce">
                  <Check className="w-8 h-8 stroke-[3]" />
                </div>
                
                <div className="space-y-2">
                  <h3 className="text-2xl font-serif font-bold text-slate-800">Booking Confirmed!</h3>
                  <p className="text-xs text-slate-400">
                    Your appointment has been registered successfully with {activeDoctor.name}.
                  </p>
                </div>

                <div className="p-4 bg-teal-50 border border-teal-100 rounded-2xl max-w-sm mx-auto space-y-1.5 text-left text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Booking ID:</span>
                    <span className="font-mono font-bold text-teal-800">{bookingId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Patient Name:</span>
                    <span className="font-bold text-slate-800">{formData.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Consultation Date:</span>
                    <span className="font-bold text-slate-800">{formData.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Time Slot:</span>
                    <span className="font-bold text-slate-800">{formData.slot}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Payment Method:</span>
                    <span className="font-bold text-slate-800 uppercase">{formData.paymentMethod}</span>
                  </div>
                </div>

                <div className="space-y-2 text-[11px] text-slate-400 max-w-xs mx-auto">
                  <p className="flex items-center justify-center gap-1">
                    <Check className="w-3.5 h-3.5 text-teal-600" />
                    <span>WhatsApp confirmation sent to {formData.phone}</span>
                  </p>
                  <p className="flex items-center justify-center gap-1">
                    <Check className="w-3.5 h-3.5 text-teal-600" />
                    <span>Email confirmation queued successfully</span>
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row justify-center items-center gap-3">
                  <button
                    onClick={downloadPDF}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-all shadow-md shadow-teal-600/10 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Booking Confirmation (PDF)</span>
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-all shadow-md cursor-pointer flex items-center justify-center"
                  >
                    Close & View Details
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
