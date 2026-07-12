import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, TrendingUp, Coins, FileText, Calendar, Clock, Plus, ArrowLeft, 
  Mail, Phone, ShieldCheck, Check, X, Trash2, Download, Eye, Activity, 
  Lock, KeyRound, LockKeyhole, RefreshCw, LogOut, CheckCircle2, ShieldAlert,
  CalendarDays, Settings
} from 'lucide-react';
import { 
  supabase, 
  getSchedules, 
  saveSchedule, 
  deleteSchedule, 
  getSlotsForDate, 
  saveSlot, 
  deleteSlot, 
  timeToMinutes, 
  minutesToTime, 
  generateSlotsFromSchedule, 
  matchesDays,
  Schedule, 
  Slot,
  getSlotDuration,
  saveSlotDuration,
  saveSlotOverride,
  getSlotOverridesForDate
} from '../supabase';
import { DOCTORS } from '../data';
import { DoctorProfile } from '../types';
import { jsPDF } from 'jspdf';

// Helper to serialize metadata inside the existing 'concern' field safely
export function parseConcern(concernStr: string) {
  if (!concernStr) return { doctor: 'neuro', date: '', slot: '', status: 'Pending', fee: 300, prescription: '', notes: '', cleanConcern: '', utr: '' };
  
  const doctorMatch = concernStr.match(/\[DOCTOR:([^\]]+)\]/);
  const dateMatch = concernStr.match(/\[DATE:([^\]]+)\]/);
  const slotMatch = concernStr.match(/\[SLOT:([^\]]+)\]/);
  const statusMatch = concernStr.match(/\[STATUS:([^\]]+)\]/);
  const feeMatch = concernStr.match(/\[FEE:([^\]]+)\]/);
  const rxMatch = concernStr.match(/\[PRESCRIPTION:([^\]]+)\]/);
  const notesMatch = concernStr.match(/\[NOTES:([^\]]+)\]/);
  const utrMatch = concernStr.match(/\[UTR:([^\]]+)\]/);

  // Strip brackets for patient viewing
  const cleanConcern = concernStr.replace(/\[[^\]]+\]/g, '').trim();

  return {
    doctor: (doctorMatch ? doctorMatch[1] : 'neuro') as 'neuro' | 'ortho',
    date: dateMatch ? dateMatch[1] : '',
    slot: slotMatch ? slotMatch[1] : '',
    status: (statusMatch ? statusMatch[1] : 'Pending') as 'Pending' | 'Approved' | 'Completed' | 'Cancelled',
    fee: feeMatch ? parseFloat(feeMatch[1]) : 300,
    prescription: rxMatch ? rxMatch[1] : '',
    notes: notesMatch ? notesMatch[1] : '',
    utr: utrMatch ? utrMatch[1] : '',
    cleanConcern
  };
}

export function buildConcern(originalConcern: string, updates: { doctor?: string; date?: string; slot?: string; status?: string; fee?: number; prescription?: string; notes?: string; utr?: string }) {
  const current = parseConcern(originalConcern);
  const merged = { ...current, ...updates };
  
  return `[DOCTOR:${merged.doctor}] [DATE:${merged.date}] [SLOT:${merged.slot}] [STATUS:${merged.status}] [FEE:${merged.fee}]` +
         (merged.utr ? ` [UTR:${merged.utr}]` : '') +
         (merged.prescription ? ` [PRESCRIPTION:${merged.prescription}]` : '') +
         (merged.notes ? ` [NOTES:${merged.notes}]` : '') +
         ` ${merged.cleanConcern}`;
}

interface DashboardsProps {
  doctors: DoctorProfile[];
  setDoctors: React.Dispatch<React.SetStateAction<DoctorProfile[]>>;
  neuroServices: any[];
  setNeuroServices: React.Dispatch<React.SetStateAction<any[]>>;
  orthoServices: any[];
  setOrthoServices: React.Dispatch<React.SetStateAction<any[]>>;
}

export default function Dashboards({ doctors, setDoctors, neuroServices, setNeuroServices, orthoServices, setOrthoServices }: DashboardsProps) {
  const [role, setRole] = useState<'Guest' | 'Super Admin' | 'Neurologist' | 'Orthodontist' | 'Patient'>('Guest');
  const [password, setPassword] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientBookingId, setPatientBookingId] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'appointments' | 'finances' | 'prescriptions' | 'seo'>('overview');

  // Consultation Schedule Management States
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [selectedDoctorSched, setSelectedDoctorSched] = useState<'neuro' | 'ortho'>('neuro');
  const [schedDays, setSchedDays] = useState('Monday – Saturday');
  const [schedSession, setSchedSession] = useState('Morning');
  const [schedStart, setSchedStart] = useState('11:30 AM');
  const [schedEnd, setSchedEnd] = useState('02:00 PM');
  const [schedsLoading, setSchedsLoading] = useState(false);
  const [editingSchedId, setEditingSchedId] = useState<string | null>(null);

  // New Day Group & Session management states
  const [activeAddSessionDayGroup, setActiveAddSessionDayGroup] = useState<string | null>(null);
  const [activeEditSessionId, setActiveEditSessionId] = useState<string | null>(null);
  const [sessionNameInput, setSessionNameInput] = useState('');
  const [sessionStartInput, setSessionStartInput] = useState('11:30 AM');
  const [sessionEndInput, setSessionEndInput] = useState('02:00 PM');

  const [newDayGroupName, setNewDayGroupName] = useState('');
  const [newDayGroupSessionName, setNewDayGroupSessionName] = useState('Morning');
  const [newDayGroupStart, setNewDayGroupStart] = useState('11:30 AM');
  const [newDayGroupEnd, setNewDayGroupEnd] = useState('02:00 PM');

  // Appointment Slot Management States
  const [selectedDoctorSlot, setSelectedDoctorSlot] = useState<'neuro' | 'ortho'>('neuro');
  const [selectedSlotDate, setSelectedSlotDate] = useState(() => {
    return new Date(Date.now() + 86400000).toISOString().split('T')[0]; // Tomorrow
  });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotDuration, setSlotDuration] = useState<number>(30);
  
  // Manual override states
  const [overrideDate, setOverrideDate] = useState(() => {
    return new Date(Date.now() + 86400000).toISOString().split('T')[0]; // Tomorrow
  });
  const [overrideTime, setOverrideTime] = useState('11:30 AM');
  const [overrideEnabled, setOverrideEnabled] = useState(true);
  const [overrideStatusMsg, setOverrideStatusMsg] = useState('');

  // Load schedules on load
  const loadSchedules = async () => {
    setSchedsLoading(true);
    try {
      const data = await getSchedules();
      setSchedules(data || []);
    } catch (err) {
      console.error("Error fetching schedules:", err);
    } finally {
      setSchedsLoading(false);
    }
  };

  // Load slots on date/doctor change
  const loadSlots = async () => {
    setSlotsLoading(true);
    try {
      const data = await getSlotsForDate(selectedDoctorSlot, selectedSlotDate);
      setSlots(data || []);
      const dur = await getSlotDuration(selectedDoctorSlot);
      setSlotDuration(dur);
    } catch (err) {
      console.error("Error fetching slots:", err);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleDurationChange = async (duration: number) => {
    setSlotDuration(duration);
    try {
      await saveSlotDuration(selectedDoctorSlot, duration);
      await loadSlots();
    } catch (err) {
      console.error("Failed to save slot duration:", err);
    }
  };

  const handleOverrideChange = async (dateVal: string, timeVal: string, enabledVal: boolean) => {
    setOverrideDate(dateVal);
    setOverrideTime(timeVal);
    setOverrideEnabled(enabledVal);
    setOverrideStatusMsg('Saving override...');
    try {
      await saveSlotOverride(selectedDoctorSlot, dateVal, timeVal, enabledVal);
      setOverrideStatusMsg(`✓ Auto-saved override: ${timeVal} on ${dateVal} set to ${enabledVal ? 'Available' : 'Disabled'}`);
      
      // If the override belongs to the active slots view date, reload slots immediately!
      if (dateVal === selectedSlotDate) {
        await loadSlots();
      }
    } catch (err) {
      setOverrideStatusMsg('❌ Failed to save override');
      console.error("Failed to save slot override:", err);
    }
  };

  const handleScheduleFieldChange = async (id: string, field: keyof Schedule, value: string) => {
    // Update local state first for instant feedback
    setSchedules(prev => {
      const exists = prev.some(s => s.id === id);
      if (exists) {
        return prev.map(s => s.id === id ? { ...s, [field]: value } : s);
      } else {
        const defaults: Record<string, Schedule> = {
          'neuro-fixed-1': { id: 'neuro-fixed-1', doctorId: 'neuro', days: 'Monday - Saturday', session: 'Morning Session', startTime: '11:30 AM', endTime: '02:00 PM' },
          'neuro-fixed-2': { id: 'neuro-fixed-2', doctorId: 'neuro', days: 'Monday - Saturday', session: 'Evening Session', startTime: '05:00 PM', endTime: '08:30 PM' },
          'ortho-fixed-1': { id: 'ortho-fixed-1', doctorId: 'ortho', days: 'Monday - Saturday', session: 'Morning Session', startTime: '11:30 AM', endTime: '02:00 PM' },
          'ortho-fixed-2': { id: 'ortho-fixed-2', doctorId: 'ortho', days: 'Monday - Saturday', session: 'Evening Session', startTime: '05:00 PM', endTime: '08:30 PM' }
        };
        const base = defaults[id];
        return [...prev, { ...base, [field]: value }];
      }
    });

    // Find the full updated item to save to Supabase
    setSchedules(current => {
      const target = current.find(s => s.id === id);
      if (target) {
        saveSchedule(target).catch(err => console.error("Autosave schedule failed:", err));
      }
      return current;
    });
  };

  const handleSlotFieldChange = async (id: string, field: keyof Slot, value: any) => {
    // Update local state first for instant feedback
    setSlots(prev => {
      const exists = prev.some(s => s.id === id);
      if (exists) {
        return prev.map(s => s.id === id ? { ...s, [field]: value } : s);
      } else {
        const defaults: Record<string, Slot> = {
          'fixed-1': { id: 'fixed-1', doctorId: selectedDoctorSlot, date: selectedSlotDate, time: '11:30 AM', enabled: true, duration: 30 },
          'fixed-2': { id: 'fixed-2', doctorId: selectedDoctorSlot, date: selectedSlotDate, time: '12:00 PM', enabled: true, duration: 30 },
          'fixed-3': { id: 'fixed-3', doctorId: selectedDoctorSlot, date: selectedSlotDate, time: '05:00 PM', enabled: true, duration: 30 },
          'fixed-4': { id: 'fixed-4', doctorId: selectedDoctorSlot, date: selectedSlotDate, time: '05:30 PM', enabled: true, duration: 30 }
        };
        const base = defaults[id];
        return [...prev, { ...base, [field]: value }];
      }
    });

    // Find the full updated item to save to Supabase
    setSlots(current => {
      const target = current.find(s => s.id === id);
      if (target) {
        saveSlot(target).catch(err => console.error("Autosave slot failed:", err));
      }
      return current;
    });
  };

  useEffect(() => {
    if (role === 'Super Admin' && isAuthorized) {
      loadSchedules();
    }
  }, [role, isAuthorized]);

  useEffect(() => {
    if (role === 'Super Admin' && isAuthorized) {
      loadSlots();
    }
  }, [role, isAuthorized, selectedDoctorSlot, selectedSlotDate]);

  const handleCreateDayGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDayGroupName.trim() || !newDayGroupSessionName.trim() || !newDayGroupStart.trim() || !newDayGroupEnd.trim()) {
      alert("All fields are required to create a Day Group.");
      return;
    }
    try {
      setSchedsLoading(true);
      const newSessId = Math.random().toString(36).substr(2, 9);
      await saveSchedule({
        id: newSessId,
        doctorId: selectedDoctorSched,
        days: newDayGroupName.trim(),
        session: newDayGroupSessionName.trim(),
        startTime: newDayGroupStart.trim(),
        endTime: newDayGroupEnd.trim(),
      });
      setNewDayGroupName('');
      setNewDayGroupSessionName('Morning');
      setNewDayGroupStart('11:30 AM');
      setNewDayGroupEnd('02:00 PM');
      await loadSchedules();
    } catch (err) {
      alert("Failed to create Day Group");
    } finally {
      setSchedsLoading(false);
    }
  };

  const handleDeleteDayGroup = async (daysName: string) => {
    if (!confirm(`Are you sure you want to delete the "${daysName}" Day Group and all its sessions?`)) return;
    try {
      setSchedsLoading(true);
      
      // Remove immediately from UI state
      setSchedules(prev => prev.filter(s => !(s.doctorId === selectedDoctorSched && s.days && s.days.trim() === daysName.trim())));
      
      // Query the actual database records matching the daysName
      const { data, error } = await supabase
        .from('appointments')
        .select('id, booking_id, concern')
        .eq('phone', 'ADMIN_SCHEDULE');
        
      if (error) throw error;
      
      if (data) {
        for (const row of data) {
          try {
            const payload = JSON.parse(row.concern);
            const docId = payload.doctorId || (row.booking_id.startsWith('SCHEDULE-') ? row.booking_id.split('-')[1] : '');
            const dName = payload.days || '';
            if (docId === selectedDoctorSched && dName.trim() === daysName.trim()) {
              // Delete by database primary key id
              await supabase
                .from('appointments')
                .delete()
                .eq('id', row.id);
            }
          } catch (e) {
            console.error("Failed to parse/delete schedule row:", e);
          }
        }
      }
      
      await loadSchedules();
    } catch (err) {
      alert("Failed to delete day group");
    } finally {
      setSchedsLoading(false);
    }
  };

  const handleDeleteSession = async (sessId: string) => {
    if (!confirm("Are you sure you want to delete this session?")) return;
    try {
      setSchedsLoading(true);
      
      const normalizeId = (id: any) => {
        if (!id) return '';
        const idStr = String(id);
        return idStr.replace(/^(neuro|ortho)-/, '');
      };

      const targetSess = schedules.find(s => s.id && normalizeId(s.id) === normalizeId(sessId));
      const daysName = targetSess ? targetSess.days : '';
      
      // Remove immediately from UI state
      setSchedules(prev => prev.filter(s => s.id && normalizeId(s.id) !== normalizeId(sessId)));
      
      // Delete from Supabase by querying actual database records
      const { data, error } = await supabase
        .from('appointments')
        .select('id, booking_id, concern')
        .eq('phone', 'ADMIN_SCHEDULE');
        
      if (error) throw error;
      
      if (data) {
        for (const row of data) {
          try {
            const payload = JSON.parse(row.concern);
            const dbSessId = payload.id || row.booking_id.replace('SCHEDULE-', '');
            if (dbSessId && normalizeId(dbSessId) === normalizeId(sessId)) {
              await supabase
                .from('appointments')
                .delete()
                .eq('id', row.id);
            }
          } catch (e) {
            console.error("Failed to parse/delete session row:", e);
          }
        }
      }
      
      await loadSchedules();
    } catch (err) {
      alert("Failed to delete session");
    } finally {
      setSchedsLoading(false);
    }
  };

  const handleAddSessionToGroup = async (daysName: string) => {
    if (!sessionNameInput.trim() || !sessionStartInput.trim() || !sessionEndInput.trim()) {
      alert("All session fields are required.");
      return;
    }
    try {
      setSchedsLoading(true);
      const newSessionId = Math.random().toString(36).substr(2, 9);
      await saveSchedule({
        id: newSessionId,
        doctorId: selectedDoctorSched,
        days: daysName,
        session: sessionNameInput.trim(),
        startTime: sessionStartInput.trim(),
        endTime: sessionEndInput.trim(),
      });
      setActiveAddSessionDayGroup(null);
      setSessionNameInput('');
      await loadSchedules();
    } catch (err) {
      alert("Failed to add session");
    } finally {
      setSchedsLoading(false);
    }
  };

  const handleUpdateSession = async (sessId: string, daysName: string) => {
    if (!sessionNameInput.trim() || !sessionStartInput.trim() || !sessionEndInput.trim()) {
      alert("All session fields are required.");
      return;
    }
    try {
      setSchedsLoading(true);
      await saveSchedule({
        id: sessId,
        doctorId: selectedDoctorSched,
        days: daysName,
        session: sessionNameInput.trim(),
        startTime: sessionStartInput.trim(),
        endTime: sessionEndInput.trim(),
      });
      setActiveEditSessionId(null);
      setSessionNameInput('');
      await loadSchedules();
    } catch (err) {
      alert("Failed to update session");
    } finally {
      setSchedsLoading(false);
    }
  };

  // Dynamic slot handlers are declared below or handled inline with the new state.
  
  // Action inputs
  const [selectedAppointment, setSelectedAppointment] = useState<any | null>(null);
  const [rxInput, setRxInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Fetch appointments
  const fetchAppointmentsData = async () => {
    setLoading(true);
    try {
      let query = supabase.from('appointments').select('*');
      
      if (role === 'Neurologist') {
        query = query.like('concern', '%[DOCTOR:neuro]%');
      } else if (role === 'Orthodontist') {
        query = query.like('concern', '%[DOCTOR:ortho]%');
      } else if (role === 'Patient') {
        const cleanPhone = patientPhone.trim();
        const formattedPhone = cleanPhone.startsWith('+91 ') ? cleanPhone : `+91 ${cleanPhone}`;
        query = query.or(`phone.eq.${cleanPhone},phone.eq.${formattedPhone}`);
      }

      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      setAppointments(data || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role !== 'Guest' && isAuthorized) {
      fetchAppointmentsData();
    }
  }, [role, isAuthorized]);

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (role === 'Super Admin') {
      if (password === 'EliteAdmin2026') {
        setIsAuthorized(true);
      } else {
        setLoginError('Invalid Administrator Security PIN.');
        return;
      }
    } else if (role === 'Neurologist') {
      if (password === 'neuro123') {
        setIsAuthorized(true);
      } else {
        setLoginError('Invalid Neurologist credential password.');
        return;
      }
    } else if (role === 'Orthodontist') {
      if (password === 'ortho123') {
        setIsAuthorized(true);
      } else {
        setLoginError('Invalid Orthodontist credential password.');
        return;
      }
    } else if (role === 'Patient') {
      const cleanPhone = patientPhone.trim();
      const cleanBookingId = patientBookingId.trim().toUpperCase();

      if (!cleanPhone || !cleanBookingId) {
        setLoginError('Both Registered Mobile Number and Booking ID are required.');
        return;
      }

      if (!/^\d{10}$/.test(cleanPhone)) {
        setLoginError('Please enter a valid 10-digit registered mobile number (without +91).');
        return;
      }

      setLoading(true);
      try {
        const formattedPhone = `+91 ${cleanPhone}`;
        // Verify in database that there is an appointment with this phone and booking ID
        const { data, error } = await supabase
          .from('appointments')
          .select('*')
          .eq('booking_id', cleanBookingId)
          .or(`phone.eq.${cleanPhone},phone.eq.${formattedPhone}`);

        if (error) {
          setLoginError('Database query error: ' + error.message);
          return;
        }

        if (!data || data.length === 0) {
          setLoginError('Verification failed. No matching clinical booking found with that Mobile Number and Booking ID.');
          return;
        }

        setIsAuthorized(true);
        setAppointments(data);
      } catch (err: any) {
        setLoginError('Login verification failed: ' + err.message);
      } finally {
        setLoading(false);
      }
    }
    
    // Login successful
    setPassword('');
  };

  const handleLogout = () => {
    setRole('Guest');
    setPassword('');
    setPatientPhone('');
    setPatientBookingId('');
    setIsAuthorized(false);
    setSelectedAppointment(null);
  };

  // Change appointment status (approved, completed, cancelled)
  const handleUpdateStatus = async (appId: number, originalConcern: string, newStatus: 'Pending' | 'Approved' | 'Completed' | 'Cancelled') => {
    setActionLoading(true);
    const updatedConcern = buildConcern(originalConcern, { status: newStatus });
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ concern: updatedConcern })
        .eq('id', appId);
      if (error) throw error;
      await fetchAppointmentsData();
      if (selectedAppointment && selectedAppointment.id === appId) {
        setSelectedAppointment({ ...selectedAppointment, concern: updatedConcern });
      }
    } catch (err: any) {
      alert('Error updating status: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Upload treatment notes or prescriptions
  const handleSaveTreatmentDetails = async () => {
    if (!selectedAppointment) return;
    setActionLoading(true);
    const updatedConcern = buildConcern(selectedAppointment.concern, {
      prescription: rxInput,
      notes: notesInput,
      status: 'Completed' // Auto complete on prescription write
    });
    try {
      const { error } = await supabase
        .from('appointments')
        .update({ concern: updatedConcern })
        .eq('id', selectedAppointment.id);
      if (error) throw error;
      await fetchAppointmentsData();
      setSelectedAppointment(null);
      setRxInput('');
      setNotesInput('');
      alert('Clinical record saved successfully!');
    } catch (err: any) {
      alert('Error updating details: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete booking request
  const handleDeleteBooking = async (appId: number) => {
    if (!confirm("Are you sure you want to delete this clinical record permanently?")) return;
    try {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', appId);
      if (error) throw error;
      await fetchAppointmentsData();
      setSelectedAppointment(null);
    } catch (err: any) {
      alert('Error deleting: ' + err.message);
    }
  };

  // Export mock Excel helper
  const handleExportExcel = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + ["Booking ID,Patient Name,Phone,Specialty,Date,Slot,Status,Method,Fee"].join(",") + "\n"
      + appointments.map(a => {
          const parsed = parseConcern(a.concern);
          return `"${a.booking_id}","${a.name}","${a.phone}","${parsed.doctor}","${parsed.date}","${parsed.slot}","${parsed.status}","${a.payment_method}","${parsed.fee}"`;
        }).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `clinical_appointments_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download PDF Invoice helper
  const handleDownloadPDF = (appt: any) => {
    const parsed = parseConcern(appt.concern);
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Elegant medical style invoice layout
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
    doc.text("OFFICIAL INVOICE & SLOT RESERVATION", 25, 65);

    // Horizontal divider
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.5);
    doc.line(20, 72, 190, 72);

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Invoice Metadata:", 25, 82);

    doc.setFont("helvetica", "normal");
    const labelX = 25;
    const valueX = 75;
    let y = 92;
    const details = [
      ["Booking ID:", appt.booking_id],
      ["Patient Name:", appt.name],
      ["Phone Number:", appt.phone],
      ["Assigned Doctor:", parsed.doctor === 'neuro' ? 'Dr. Rajib Dutta' : 'Dr. Swatilekha Roy Sarkar'],
      ["Department:", parsed.doctor === 'neuro' ? 'Neurology' : 'Orthodontics'],
      ["Consultation Slot:", `${parsed.date} at ${parsed.slot}`],
      ["Payment Method:", appt.payment_method],
      ["Transaction Status:", parsed.status === 'Completed' || parsed.status === 'Approved' ? 'PAID / CONFIRMED' : 'PENDING CLINIC VERIFICATION']
    ];

    details.forEach(([label, value]) => {
      doc.setFont("helvetica", "bold");
      doc.text(label, labelX, y);
      doc.setFont("helvetica", "normal");
      doc.text(String(value), valueX, y);
      y += 10;
    });

    // Table for consultation fee details
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.text("Billing Breakdown:", 25, y);
    y += 10;

    // Draw simple table headers
    doc.setDrawColor(20, 110, 120);
    doc.setFillColor(240, 248, 248);
    doc.rect(25, y, 160, 8, 'F');
    doc.setFontSize(10);
    doc.setTextColor(20, 110, 120);
    doc.text("Description", 28, y + 6);
    doc.text("Qty", 125, y + 6);
    doc.text("Amount", 155, y + 6);

    y += 8;
    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "normal");
    doc.text("Clinical Consultation & Diagnosis Slot", 28, y + 6);
    doc.text("1", 125, y + 6);
    doc.text(`INR ${parsed.fee.toFixed(2)}`, 155, y + 6);

    y += 10;
    doc.setDrawColor(220, 220, 220);
    doc.line(25, y, 185, y);

    y += 5;
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL DUE:", 110, y + 5);
    doc.setTextColor(20, 110, 120);
    doc.text(`INR ${parsed.fee.toFixed(2)}`, 155, y + 5);

    // Footer terms
    y = 230;
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.setFont("helvetica", "bold");
    doc.text("Please Note:", 25, y);
    doc.setFont("helvetica", "normal");
    doc.text("- This receipt acts as official proof of slot reservation at the clinic.", 25, y + 5);
    doc.text("- Kindly present this document at our Cooch Behar reception desk on arrival.", 25, y + 10);
    doc.text("- For any help or to reschedule, please call our Booking Number: +91 74117 15672.", 25, y + 15);

    // Signature stamp
    y = 250;
    doc.setDrawColor(20, 110, 120);
    doc.line(130, y, 180, y);
    doc.setFont("helvetica", "bold");
    doc.text("Clinic Accountant Signature", 132, y + 6);
    doc.setFont("helvetica", "normal");
    doc.text("Elite Neurocare & Orthodontics", 132, y + 11);

    doc.save(`Invoice_${appt.booking_id}.pdf`);
  };

  // Filter lists based on role
  const getFilteredAppointments = () => {
    const patientOnly = appointments.filter(a => a.phone !== 'ADMIN_SCHEDULE' && a.phone !== 'ADMIN_SLOT');
    if (role === 'Super Admin') return patientOnly;
    if (role === 'Neurologist') {
      return patientOnly.filter(a => parseConcern(a.concern).doctor === 'neuro');
    }
    if (role === 'Orthodontist') {
      return patientOnly.filter(a => parseConcern(a.concern).doctor === 'ortho');
    }
    if (role === 'Patient') {
      const cleanPhone = patientPhone.trim();
      const formattedPhone = cleanPhone.startsWith('+91 ') ? cleanPhone : `+91 ${cleanPhone}`;
      return patientOnly.filter(a => a.phone === cleanPhone || a.phone === formattedPhone);
    }
    return [];
  };

  const filteredList = getFilteredAppointments();

  // Financial statistics calculations
  const calculateFinances = () => {
    let totalNeuroRevenue = 0;
    let totalOrthoRevenue = 0;
    let approvedNeuroCount = 0;
    let approvedOrthoCount = 0;

    appointments.forEach(a => {
      if (a.phone === 'ADMIN_SCHEDULE' || a.phone === 'ADMIN_SLOT') return;
      const p = parseConcern(a.concern);
      const isCountable = p.status === 'Approved' || p.status === 'Completed';
      if (isCountable) {
        if (p.doctor === 'neuro') {
          totalNeuroRevenue += p.fee;
          approvedNeuroCount++;
        } else {
          totalOrthoRevenue += p.fee;
          approvedOrthoCount++;
        }
      }
    });

    return {
      neuroRev: totalNeuroRevenue,
      orthoRev: totalOrthoRevenue,
      neuroCount: approvedNeuroCount,
      orthoCount: approvedOrthoCount,
      totalRev: totalNeuroRevenue + totalOrthoRevenue
    };
  };

  const stats = calculateFinances();

  const filteredSchedules = schedules.filter(s => s.doctorId === selectedDoctorSched);
  
  const groupSchedulesLocal = (scheds: Schedule[]) => {
    const groups: { [key: string]: { days: string; sessions: Schedule[] } } = {};
    scheds.forEach(s => {
      const normalizedDays = s.days.trim();
      if (!groups[normalizedDays]) {
        groups[normalizedDays] = {
          days: normalizedDays,
          sessions: []
        };
      }
      if (!groups[normalizedDays].sessions.some(existing => existing.id === s.id)) {
        groups[normalizedDays].sessions.push(s);
      }
    });
    return Object.values(groups);
  };

  const groupedList = groupSchedulesLocal(filteredSchedules);

  return (
    <section className="py-12 bg-slate-50 min-h-screen" id="dashboard-portal-section">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Guest View: Portal Selector */}
        {role === 'Guest' ? (
          <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-100 shadow-xl space-y-6">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center mx-auto shadow-inner">
                <Lock className="w-6 h-6 animate-pulse" />
              </div>
              <h2 className="text-2xl font-serif font-bold text-slate-800">Clinical Portal Login</h2>
              <p className="text-xs text-slate-400">Select your role to access billing & appointment records securely.</p>
            </div>

            {/* Selector Grid */}
            <div className="grid grid-cols-2 gap-3">
              {(['Patient', 'Neurologist', 'Orthodontist', 'Super Admin'] as const).map(r => (
                <button
                  key={r}
                  onClick={() => {
                    setRole(r);
                    setLoginError('');
                  }}
                  className="py-3 px-2 border border-slate-200 hover:border-teal-500 rounded-2xl text-xs font-bold text-slate-700 bg-slate-50/50 hover:bg-white transition-all cursor-pointer text-center"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Locked Form/Verification view before entering actual dashboard */
          <div className="space-y-6">
            
            {/* Header Navigation Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 bg-white border border-slate-100 rounded-3xl shadow-sm gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 font-bold text-[10px] uppercase tracking-wider">
                    {role} View Active
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-slate-800">
                  {role === 'Patient' ? 'Patient Medical Dashboard' : `${role} Dashboard`}
                </h2>
                <p className="text-xs text-slate-400">Secure session is verified and encrypted in real-time.</p>
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-4 py-2 border border-red-200 hover:bg-red-50 text-red-600 hover:text-red-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Exit Session</span>
              </button>
            </div>

            {/* AUTH CHALLENGE INPUTS */}
            {role === 'Super Admin' && !isAuthorized && (
              <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-100 shadow-lg space-y-5">
                <div className="text-center space-y-1.5">
                  <LockKeyhole className="w-10 h-10 text-teal-600 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-800">Security Gate Challenge</h3>
                  <p className="text-xs text-slate-400">Enter Admin security code to verify administrative privilege.</p>
                </div>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase">Administrator PIN</label>
                    <input 
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter 'EliteAdmin2026' to bypass"
                      className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all"
                    />
                    <p className="text-[10px] text-slate-400">Bypass PIN: <span className="font-mono text-teal-600">EliteAdmin2026</span></p>
                  </div>
                  {loginError && <p className="text-xs font-bold text-red-500">{loginError}</p>}
                  <button type="submit" className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl cursor-pointer">
                    Unlock Portal
                  </button>
                </form>
              </div>
            )}

            {role === 'Neurologist' && !isAuthorized && (
              <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-100 shadow-lg space-y-5">
                <div className="text-center space-y-1.5">
                  <LockKeyhole className="w-10 h-10 text-teal-600 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-800">Neurologist Authorization</h3>
                  <p className="text-xs text-slate-400">Enter specialized Neurologist PIN to open clinic schedules.</p>
                </div>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase">Neurologist PIN</label>
                    <input 
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter 'neuro123' to bypass"
                      className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all"
                    />
                    <p className="text-[10px] text-slate-400">Bypass PIN: <span className="font-mono text-teal-600">neuro123</span></p>
                  </div>
                  {loginError && <p className="text-xs font-bold text-red-500">{loginError}</p>}
                  <button type="submit" className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl cursor-pointer">
                    Unlock Schedules
                  </button>
                </form>
              </div>
            )}

            {role === 'Orthodontist' && !isAuthorized && (
              <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-100 shadow-lg space-y-5">
                <div className="text-center space-y-1.5">
                  <LockKeyhole className="w-10 h-10 text-teal-600 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-800">Orthodontist Authorization</h3>
                  <p className="text-xs text-slate-400">Enter MDS Specialist PIN to manage smile designs & dental aligners.</p>
                </div>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase">Orthodontist PIN</label>
                    <input 
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter 'ortho123' to bypass"
                      className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all"
                    />
                    <p className="text-[10px] text-slate-400">Bypass PIN: <span className="font-mono text-teal-600">ortho123</span></p>
                  </div>
                  {loginError && <p className="text-xs font-bold text-red-500">{loginError}</p>}
                  <button type="submit" className="w-full py-3 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl cursor-pointer">
                    Unlock Ortho Suite
                  </button>
                </form>
              </div>
            )}

            {role === 'Patient' && !isAuthorized && (
              <div className="max-w-md mx-auto bg-white p-8 rounded-3xl border border-slate-100 shadow-lg space-y-5">
                <div className="text-center space-y-1.5">
                  <LockKeyhole className="w-10 h-10 text-teal-600 mx-auto animate-bounce" style={{ animationDuration: '3s' }} />
                  <h3 className="text-lg font-bold text-slate-800">Patient Verification Desk</h3>
                  <p className="text-xs text-slate-400">Enter your registered 10-digit mobile number and Booking ID to securely pull your clinical invoices, slot details, and rx documents.</p>
                </div>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase">Registered Phone Number</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-4 text-sm font-bold text-slate-500 select-none">
                        +91
                      </span>
                      <input 
                        type="text"
                        value={patientPhone}
                        onChange={(e) => {
                          const cleanVal = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setPatientPhone(cleanVal);
                        }}
                        placeholder="10-digit mobile number"
                        className="w-full pl-14 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all font-semibold"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-slate-500 uppercase">Clinical Booking ID</label>
                    <input 
                      type="text"
                      value={patientBookingId}
                      onChange={(e) => setPatientBookingId(e.target.value)}
                      placeholder="E.g. ENC-2026-123456"
                      className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-sm focus:outline-none focus:border-teal-500 focus:bg-white transition-all font-mono font-bold uppercase"
                    />
                  </div>

                  {loginError && <p className="text-xs font-bold text-red-500 bg-red-50 border border-red-100 p-2.5 rounded-xl">{loginError}</p>}
                  
                  <button type="submit" disabled={loading} className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold text-xs rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5">
                    {loading ? 'Verifying Credentials...' : 'Verify & Enter My Portal'}
                  </button>
                </form>
              </div>
            )}


            {/* ============================================================== */}
            {/* FULLY UNLOCKED DASHBOARD VIEWS */}
            {/* ============================================================== */}
            {isAuthorized && (
              
              <div className="space-y-8">
                
                {/* 1. Super Admin Overview Cards & Metrics */}
                {role === 'Super Admin' && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-fadeIn">
                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Appointments</span>
                        <p className="text-3xl font-serif font-bold text-slate-800">{appointments.length}</p>
                      </div>
                      <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center">
                        <FileText className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Neurology Revenue</span>
                        <p className="text-3xl font-serif font-bold text-teal-600">₹{stats.neuroRev.toFixed(2)}</p>
                      </div>
                      <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ortho Revenue</span>
                        <p className="text-3xl font-serif font-bold text-blue-600">₹{stats.orthoRev.toFixed(2)}</p>
                      </div>
                      <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                        <Coins className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Collection</span>
                        <p className="text-3xl font-serif font-bold text-slate-800">₹{stats.totalRev.toFixed(2)}</p>
                      </div>
                      <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                    </div>
                  </div>
                )}

                {role === 'Super Admin' && (
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                    <div className="border-b border-slate-100 pb-4">
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-teal-600" />
                        <span>Clinical Configuration Panel</span>
                      </h3>
                      <p className="text-xs text-slate-400">Modify consultation fees and manage clinical services live across the platform.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Doctor Fees and Timings */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Consultation Fees & Schedules</h4>
                        <div className="space-y-3">
                          {doctors.map(doc => (
                            <div key={doc.id} className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100 space-y-3">
                              <div className="flex justify-between items-center">
                                <span className="text-xs font-bold text-slate-700">{doc.name}</span>
                                <span className="text-[10px] font-bold uppercase text-teal-600 px-2 py-0.5 bg-teal-50 rounded-full">{doc.id === 'neuro' ? 'Neurology' : 'Orthodontics'}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-slate-400 uppercase">Consultation Fee (₹)</label>
                                  <input
                                    type="number"
                                    value={doc.consultationFee}
                                    onChange={(e) => {
                                      const fee = parseFloat(e.target.value) || 0;
                                      setDoctors(prev => {
                                        const updated = prev.map(d => d.id === doc.id ? { ...d, consultationFee: fee } : d);
                                        localStorage.setItem('clinic_doctors', JSON.stringify(updated));
                                        return updated;
                                      });
                                    }}
                                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-teal-500"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-bold text-slate-400 uppercase">Timings</label>
                                  <input
                                    type="text"
                                    value={doc.timings}
                                    onChange={(e) => {
                                      const time = e.target.value;
                                      setDoctors(prev => {
                                        const updated = prev.map(d => d.id === doc.id ? { ...d, timings: time } : d);
                                        localStorage.setItem('clinic_doctors', JSON.stringify(updated));
                                        return updated;
                                      });
                                    }}
                                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:border-teal-500"
                                  />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Clinical Services Managers */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Clinical Services Management</h4>
                        
                        <div className="space-y-4">
                          {/* Neuro services list */}
                          <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100 space-y-3">
                            <span className="text-xs font-bold text-slate-700 block">Neurology Department Services</span>
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                              {neuroServices.map((srv, idx) => (
                                <div key={srv.id} className="flex justify-between items-center text-xs bg-white p-2 rounded-lg border border-slate-100">
                                  <span className="font-semibold text-slate-700 truncate max-w-[200px]">{srv.name}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const updated = neuroServices.filter((_, i) => i !== idx);
                                      setNeuroServices(updated);
                                      localStorage.setItem('clinic_neuro_services', JSON.stringify(updated));
                                    }}
                                    className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                            
                            {/* Add neuro service */}
                            <form onSubmit={(e) => {
                              e.preventDefault();
                              const form = e.currentTarget;
                              const input = form.elements.namedItem('srvName') as HTMLInputElement;
                              if (!input.value.trim()) return;
                              const srv = { id: `ns-${Date.now()}`, name: input.value.trim(), desc: 'Dynamically configured neurology clinical therapy.' };
                              const updated = [...neuroServices, srv];
                              setNeuroServices(updated);
                              localStorage.setItem('clinic_neuro_services', JSON.stringify(updated));
                              input.value = '';
                            }} className="flex gap-2">
                              <input
                                type="text"
                                name="srvName"
                                placeholder="New Neurology Service..."
                                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-teal-500"
                              />
                              <button type="submit" className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center justify-center cursor-pointer">
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </form>
                          </div>

                          {/* Ortho services list */}
                          <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100 space-y-3">
                            <span className="text-xs font-bold text-slate-700 block">Orthodontics Department Services</span>
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                              {orthoServices.map((srv, idx) => (
                                <div key={srv.id} className="flex justify-between items-center text-xs bg-white p-2 rounded-lg border border-slate-100">
                                  <span className="font-semibold text-slate-700 truncate max-w-[200px]">{srv.name}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const updated = orthoServices.filter((_, i) => i !== idx);
                                      setOrthoServices(updated);
                                      localStorage.setItem('clinic_ortho_services', JSON.stringify(updated));
                                    }}
                                    className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                            
                            {/* Add ortho service */}
                            <form onSubmit={(e) => {
                              e.preventDefault();
                              const form = e.currentTarget;
                              const input = form.elements.namedItem('srvName') as HTMLInputElement;
                              if (!input.value.trim()) return;
                              const srv = { id: `os-${Date.now()}`, name: input.value.trim(), desc: 'Dynamically configured orthodontic alignment.' };
                              const updated = [...orthoServices, srv];
                              setOrthoServices(updated);
                              localStorage.setItem('clinic_ortho_services', JSON.stringify(updated));
                              input.value = '';
                            }} className="flex gap-2">
                              <input
                                type="text"
                                name="srvName"
                                placeholder="New Ortho Service..."
                                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-teal-500"
                              />
                              <button type="submit" className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold flex items-center justify-center cursor-pointer">
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </form>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {role === 'Super Admin' && (
                  <div className="space-y-12">
                    
                    {/* SECTION 1: PATIENT APPOINTMENTS */}
                    <div id="section-patient-appointments" className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden space-y-4">
                      <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/20">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-sans">
                            Section 1
                          </span>
                          <h3 className="text-lg font-bold text-slate-800 mt-1 flex items-center gap-2">
                            <Users className="w-5 h-5 text-teal-600" />
                            <span>Patient Appointments</span>
                          </h3>
                          <p className="text-xs text-slate-400">Displaying only real patient clinical booking requests. Administrator schedules never mix here.</p>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            type="button"
                            onClick={fetchAppointmentsData}
                            className="p-2 border border-slate-200 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                            title="Refresh Queue"
                          >
                            <RefreshCw className="w-4 h-4" />
                          </button>
                          <button 
                            type="button"
                            onClick={handleExportExcel}
                            className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 text-white font-bold text-xs rounded-xl hover:bg-slate-900 transition-all cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Export Report</span>
                          </button>
                        </div>
                      </div>

                      {filteredList.length === 0 ? (
                        <div className="p-16 text-center text-slate-400 space-y-2">
                          <ShieldAlert className="w-10 h-10 text-slate-300 mx-auto" />
                          <p className="text-sm font-bold text-slate-600">No Patient Bookings Found</p>
                          <p className="text-xs max-w-xs mx-auto">Patient submissions will automatically sync here in real-time.</p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                                <th className="py-4 px-6">Booking ID</th>
                                <th className="py-4 px-6">Patient Name</th>
                                <th className="py-4 px-6">Mobile Number</th>
                                <th className="py-4 px-6">Doctor</th>
                                <th className="py-4 px-6">Department</th>
                                <th className="py-4 px-6">Appointment Date</th>
                                <th className="py-4 px-6">Appointment Time</th>
                                <th className="py-4 px-6">Payment Status</th>
                                <th className="py-4 px-6">Appointment Status</th>
                                <th className="py-4 px-6 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredList.map(item => {
                                const p = parseConcern(item.concern);
                                const assignedDoc = doctors.find(d => d.id === p.doctor);
                                return (
                                  <tr key={item.id} className="hover:bg-slate-50/30 transition-colors">
                                    <td className="py-4 px-6 font-mono font-bold text-slate-700">{item.booking_id}</td>
                                    <td className="py-4 px-6 font-bold text-slate-800">{item.name}</td>
                                    <td className="py-4 px-6 font-semibold text-slate-500">{item.phone}</td>
                                    <td className="py-4 px-6 font-semibold text-slate-700">{assignedDoc?.name || 'Unassigned'}</td>
                                    <td className="py-4 px-6">
                                      <span className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider ${
                                        p.doctor === 'neuro' ? 'bg-teal-50 text-teal-800 border border-teal-100' : 'bg-blue-50 text-blue-800 border border-blue-100'
                                      }`}>
                                        {p.doctor === 'neuro' ? 'Neurology' : 'Orthodontics'}
                                      </span>
                                    </td>
                                    <td className="py-4 px-6 font-semibold text-slate-700">{p.date}</td>
                                    <td className="py-4 px-6 font-semibold text-slate-500">{p.slot}</td>
                                    <td className="py-4 px-6">
                                      <div className="space-y-1">
                                        <span className="font-bold text-slate-600 uppercase">{item.payment_method}</span>
                                        {p.utr && (
                                          <p className="font-mono text-[9px] text-purple-700 font-bold bg-purple-50 border border-purple-100 px-1.5 py-0.5 rounded w-max" title="Transaction UTR ID">
                                            UTR: {p.utr}
                                          </p>
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-4 px-6">
                                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                                        p.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' :
                                        p.status === 'Completed' ? 'bg-blue-50 text-blue-700' :
                                        p.status === 'Cancelled' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                                      }`}>
                                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                        <span>{p.status}</span>
                                      </span>
                                    </td>
                                    <td className="py-4 px-6 text-right space-x-1 whitespace-nowrap">
                                      {item.payment_method === 'UPI' && p.utr && p.status === 'Pending' && (
                                        <button
                                          type="button"
                                          onClick={() => handleUpdateStatus(item.id, item.concern, 'Approved')}
                                          className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 align-middle"
                                          title="Verify payment and approve slot"
                                        >
                                          <Check className="w-3 h-3" />
                                          <span>Verify UTR</span>
                                        </button>
                                      )}
                                      
                                      {p.status === 'Pending' && (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => handleUpdateStatus(item.id, item.concern, 'Approved')}
                                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 rounded-lg transition-colors cursor-pointer inline-block align-middle"
                                            title="Approve Appointment"
                                          >
                                            <Check className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleUpdateStatus(item.id, item.concern, 'Cancelled')}
                                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800 rounded-lg transition-colors cursor-pointer inline-block align-middle"
                                            title="Reject Appointment"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        </>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedAppointment(item);
                                          setRxInput(p.prescription || '');
                                          setNotesInput(p.notes || '');
                                        }}
                                        className="p-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 hover:text-teal-800 rounded-lg transition-colors cursor-pointer inline-block align-middle"
                                        title="View Details"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleDownloadPDF(item)}
                                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 rounded-lg transition-colors cursor-pointer inline-block align-middle"
                                        title="Download Invoice"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </button>

                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteBooking(item.id);
                                        }}
                                        className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-800 rounded-lg transition-colors cursor-pointer inline-block align-middle"
                                        title="Delete Clinical Record"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* SECTION 2: CONSULTATION SCHEDULE RECORDS */}
                    <div id="section-consultation-schedules" className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-slate-50/20 p-4 -mx-6 -mt-6 rounded-t-3xl">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase bg-teal-100 text-teal-800 px-2.5 py-0.5 rounded-full font-sans">
                            Section 2
                          </span>
                          <h3 className="text-lg font-bold text-slate-800 mt-1 flex items-center gap-2">
                            <CalendarDays className="w-5 h-5 text-teal-600" />
                            <span>Consultation Schedule Records</span>
                          </h3>
                          <p className="text-xs text-slate-400">Configure and view recurring weekly consultation schedules for neurology and orthodontics.</p>
                        </div>
                        
                        <div className="flex bg-slate-100 p-1 rounded-xl">
                          <button
                            type="button"
                            onClick={() => setSelectedDoctorSched('neuro')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                              selectedDoctorSched === 'neuro'
                                ? 'bg-white text-teal-800 shadow-sm'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Dr. Rajib Dutta (Neurology)
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedDoctorSched('ortho')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                              selectedDoctorSched === 'ortho'
                                ? 'bg-white text-blue-800 shadow-sm'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Dr. Swatilekha Roy (Orthodontics)
                          </button>
                        </div>
                      </div>

                      {(() => {
                        const s1 = schedules.find(s => s.id === `${selectedDoctorSched}-fixed-1`) || {
                          id: `${selectedDoctorSched}-fixed-1`,
                          doctorId: selectedDoctorSched,
                          days: 'Monday - Saturday',
                          session: 'Morning Session',
                          startTime: '11:30 AM',
                          endTime: '02:00 PM'
                        };

                        const s2 = schedules.find(s => s.id === `${selectedDoctorSched}-fixed-2`) || {
                          id: `${selectedDoctorSched}-fixed-2`,
                          doctorId: selectedDoctorSched,
                          days: 'Monday - Saturday',
                          session: 'Evening Session',
                          startTime: '05:00 PM',
                          endTime: '08:30 PM'
                        };

                        const s3 = schedules.find(s => s.id === `${selectedDoctorSched}-fixed-3`) || {
                          id: `${selectedDoctorSched}-fixed-3`,
                          doctorId: selectedDoctorSched,
                          days: '',
                          session: '',
                          startTime: '',
                          endTime: ''
                        };

                        const s4 = schedules.find(s => s.id === `${selectedDoctorSched}-fixed-4`) || {
                          id: `${selectedDoctorSched}-fixed-4`,
                          doctorId: selectedDoctorSched,
                          days: '',
                          session: '',
                          startTime: '',
                          endTime: ''
                        };

                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {[
                              { s: s1, label: 'Schedule Block 1', badgeClass: 'bg-teal-100 text-teal-800', sub: 'First Consultation Slot' },
                              { s: s2, label: 'Schedule Block 2', badgeClass: 'bg-blue-100 text-blue-800', sub: 'Second Consultation Slot' },
                              { s: s3, label: 'Schedule Block 3', badgeClass: 'bg-amber-100 text-amber-800', sub: 'Third Consultation Slot' },
                              { s: s4, label: 'Schedule Block 4', badgeClass: 'bg-indigo-100 text-indigo-800', sub: 'Fourth Consultation Slot' }
                            ].map(({ s, label, badgeClass, sub }) => (
                              <div key={s.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4 hover:shadow-sm transition-all relative">
                                <div className="flex justify-between items-center pb-2.5 border-b border-slate-200/60">
                                  <div>
                                    <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full font-sans ${badgeClass}`}>
                                      {label}
                                    </span>
                                    <h4 className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wider">
                                      {sub}
                                    </h4>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[10px] text-teal-700 font-extrabold bg-teal-50 px-2.5 py-1 rounded-full">
                                    <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
                                    Autosaves
                                  </div>
                                </div>

                                <div className="space-y-4">
                                  <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Day Group Name</label>
                                    <input
                                      type="text"
                                      value={s.days || ''}
                                      onChange={(e) => handleScheduleFieldChange(s.id, 'days', e.target.value)}
                                      placeholder="E.g. Monday - Saturday"
                                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 text-slate-800"
                                    />
                                  </div>

                                  <div className="space-y-1">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Session Name</label>
                                    <input
                                      type="text"
                                      value={s.session || ''}
                                      onChange={(e) => handleScheduleFieldChange(s.id, 'session', e.target.value)}
                                      placeholder="E.g. Morning Session"
                                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 text-slate-800"
                                    />
                                  </div>

                                  <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1">
                                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Start Time</label>
                                      <input
                                        type="text"
                                        value={s.startTime || ''}
                                        onChange={(e) => handleScheduleFieldChange(s.id, 'startTime', e.target.value)}
                                        placeholder="E.g. 11:30 AM"
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 text-slate-800"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">End Time</label>
                                      <input
                                        type="text"
                                        value={s.endTime || ''}
                                        onChange={(e) => handleScheduleFieldChange(s.id, 'endTime', e.target.value)}
                                        placeholder="E.g. 02:00 PM"
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 text-slate-800"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>

                    {/* SECTION 3: APPOINTMENT SLOT RECORDS */}
                    <div id="section-appointment-slots" className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-slate-50/20 p-4 -mx-6 -mt-6 rounded-t-3xl">
                        <div>
                          <span className="text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-sans">
                            Section 3
                          </span>
                          <h3 className="text-lg font-bold text-slate-800 mt-1 flex items-center gap-2">
                            <Settings className="w-5 h-5 text-teal-600" />
                            <span>Appointment Slot Records</span>
                          </h3>
                          <p className="text-xs text-slate-400">Manage dynamically generated slot durations and configure override rules for specific days.</p>
                        </div>

                        <div className="flex gap-3">
                          <input
                            type="date"
                            value={selectedSlotDate}
                            onChange={(e) => setSelectedSlotDate(e.target.value)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-bold focus:outline-none focus:border-teal-500 focus:bg-white"
                          />
                          
                          <div className="flex bg-slate-100 p-1 rounded-xl">
                            <button
                              type="button"
                              onClick={() => setSelectedDoctorSlot('neuro')}
                              className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                selectedDoctorSlot === 'neuro'
                                  ? 'bg-white text-teal-800 shadow-sm'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Dr. Rajib Dutta
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedDoctorSlot('ortho')}
                              className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                                selectedDoctorSlot === 'ortho'
                                  ? 'bg-white text-blue-800 shadow-sm'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              Dr. Swatilekha Roy
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Column 1: Duration Config */}
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase bg-teal-100 text-teal-800 px-2.5 py-0.5 rounded-full font-sans">
                              Block Duration
                            </span>
                            <h4 className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wider">
                              Session Duration Size
                            </h4>
                          </div>

                          <div className="space-y-4 font-sans">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Slot Duration (Minutes)</label>
                              <select
                                value={slotDuration}
                                onChange={(e) => handleDurationChange(parseInt(e.target.value))}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 text-slate-800"
                              >
                                <option value="15">15 Minutes</option>
                                <option value="20">20 Minutes</option>
                                <option value="30">30 Minutes</option>
                                <option value="45">45 Minutes</option>
                                <option value="60">60 Minutes</option>
                              </select>
                            </div>
                            <div className="p-3.5 bg-teal-50/50 border border-teal-100 rounded-xl text-[11px] text-teal-800 leading-relaxed">
                              Changing slot duration immediately updates the public calendar slots of active consultation sessions for <strong>{selectedDoctorSlot === 'neuro' ? 'Dr. Rajib Dutta' : 'Dr. Swatilekha Roy'}</strong>.
                            </div>
                          </div>
                        </div>

                        {/* Column 2: Override Controls */}
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full font-sans">
                              Manual Override
                            </span>
                            <h4 className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wider">
                              Block / Enable Specific Slot
                            </h4>
                          </div>

                          <div className="space-y-3 font-sans">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Override Date</label>
                              <input
                                type="date"
                                value={overrideDate}
                                onChange={(e) => handleOverrideChange(e.target.value, overrideTime, overrideEnabled)}
                                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 text-slate-800"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Slot Time</label>
                              <input
                                type="text"
                                value={overrideTime}
                                onChange={(e) => handleOverrideChange(overrideDate, e.target.value, overrideEnabled)}
                                placeholder="E.g. 11:30 AM"
                                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 text-slate-800"
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Availability Status</label>
                              <select
                                value={overrideEnabled ? 'active' : 'disabled'}
                                onChange={(e) => handleOverrideChange(overrideDate, overrideTime, e.target.value === 'active')}
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500/20 text-slate-800"
                              >
                                <option value="active">Available (Active)</option>
                                <option value="disabled">Blocked (Disabled)</option>
                              </select>
                            </div>

                            {overrideStatusMsg && (
                              <div className="text-[10px] font-bold text-teal-800 bg-teal-50 border border-teal-100 p-2 rounded-lg text-center animate-pulse">
                                {overrideStatusMsg}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Column 3: Preview list of generated slots for selectedSlotDate */}
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4 lg:col-span-1">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-sans">
                              Preview Calendar View
                            </span>
                            <h4 className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wider">
                              Generated Slots on {selectedSlotDate}
                            </h4>
                          </div>

                          <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-200">
                            {slotsLoading ? (
                              <div className="text-center py-8 text-xs text-slate-400 flex items-center justify-center gap-2">
                                <span className="w-4 h-4 rounded-full border-2 border-slate-300 border-t-teal-600 animate-spin" />
                                Generating slots...
                              </div>
                            ) : slots.length === 0 ? (
                              <div className="text-center py-8 text-xs text-slate-400 italic">
                                No active consultation sessions configured for this day of week.
                              </div>
                            ) : (
                              slots.map((sl, index) => (
                                <div
                                  key={index}
                                  className={`flex justify-between items-center px-3.5 py-2.5 rounded-xl border text-xs font-semibold ${
                                    sl.enabled
                                      ? 'bg-white border-slate-200 text-slate-800'
                                      : 'bg-red-50/40 border-red-100 text-red-500/80 line-through'
                                  }`}
                                >
                                  <span>{sl.time} ({sl.duration} min)</span>
                                  <span className={`text-[9px] uppercase font-bold px-2 py-0.5 rounded-full ${
                                    sl.enabled
                                      ? 'bg-green-50 text-green-700'
                                      : 'bg-red-50 text-red-600'
                                  }`}>
                                    {sl.enabled ? 'Available' : 'Disabled'}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Doctor Specific Overview Metrics */}
                {(role === 'Neurologist' || role === 'Orthodontist') && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Managed Bookings</span>
                        <p className="text-3xl font-serif font-bold text-slate-800">{filteredList.length}</p>
                      </div>
                      <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center">
                        <FileText className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Verified Revenue</span>
                        <p className="text-3xl font-serif font-bold text-teal-600">
                          ₹{((role === 'Neurologist' ? stats.neuroRev : stats.orthoRev)).toFixed(2)}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-teal-50 text-teal-600 rounded-2xl flex items-center justify-center">
                        <TrendingUp className="w-6 h-6" />
                      </div>
                    </div>

                    <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pending Approvals</span>
                        <p className="text-3xl font-serif font-bold text-amber-600">
                          {filteredList.filter(f => parseConcern(f.concern).status === 'Pending').length}
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center">
                        <Clock className="w-6 h-6" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Patient Overview Metrics */}
                {role === 'Patient' && (
                  <div className="bg-teal-50/50 p-6 rounded-3xl border border-teal-100/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="text-lg font-bold text-teal-900">Welcome back, {filteredList[0]?.name || 'Valued Patient'}!</h4>
                      <p className="text-xs text-teal-700">You can download your verified clinical invoices or upload prescription records below.</p>
                    </div>
                    <div className="flex gap-2 text-xs font-bold text-slate-600">
                      <span className="px-3 py-1 bg-white rounded-lg border border-slate-200">Registered Phone: {patientPhone}</span>
                    </div>
                  </div>
                )}

                {/* 3. Main Data Table and Action Area */}
                <div className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
                  
                  {/* Table Control Header */}
                  <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="space-y-0.5">
                      <h3 className="text-lg font-bold text-slate-800">Clinical Records Queue</h3>
                      <p className="text-xs text-slate-400">Manage real-time bookings synced from patient submissions.</p>
                    </div>

                    {role === 'Super Admin' && (
                      <div className="flex gap-2">
                        <button 
                          onClick={fetchAppointmentsData}
                          className="p-2 border border-slate-200 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
                          title="Refresh Queue"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={handleExportExcel}
                          className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 text-white font-bold text-xs rounded-xl hover:bg-slate-900 transition-all cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export Report (Excel/CSV)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Table Area */}
                  {loading ? (
                    <div className="p-12 text-center text-slate-400 space-y-2">
                      <div className="w-8 h-8 border-2 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
                      <p className="text-xs font-medium">Fetching real-time clinical logs...</p>
                    </div>
                  ) : filteredList.length === 0 ? (
                    <div className="p-16 text-center text-slate-400 space-y-2">
                      <ShieldAlert className="w-10 h-10 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-600">No Clinical Records Found</p>
                      <p className="text-xs max-w-xs mx-auto">Make sure appointments are submitted using the public booking system with this active phone registry.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider">
                            <th className="py-4 px-6">Booking ID</th>
                            <th className="py-4 px-6">Patient</th>
                            <th className="py-4 px-6">Specialty / Doctor</th>
                            <th className="py-4 px-6">Date & Slot</th>
                            <th className="py-4 px-6">Status</th>
                            <th className="py-4 px-6">Method</th>
                            <th className="py-4 px-6 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredList.map(item => {
                            const p = parseConcern(item.concern);
                            const assignedDoc = doctors.find(d => d.id === p.doctor);
                            return (
                              <tr key={item.id} className="hover:bg-slate-50/30 transition-colors">
                                <td className="py-4 px-6 font-mono font-bold text-slate-700">{item.booking_id}</td>
                                <td className="py-4 px-6">
                                  <div>
                                    <p className="font-bold text-slate-800">{item.name}</p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">{item.phone}</p>
                                  </div>
                                </td>
                                <td className="py-4 px-6">
                                  <div className="space-y-1">
                                    <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider ${
                                      p.doctor === 'neuro' ? 'bg-teal-50 text-teal-800 border border-teal-100' : 'bg-blue-50 text-blue-800 border border-blue-100'
                                    }`}>
                                      {p.doctor === 'neuro' ? 'Neurology' : 'Orthodontics'}
                                    </span>
                                    <p className="text-[10px] font-medium text-slate-500">{assignedDoc?.name}</p>
                                  </div>
                                </td>
                                <td className="py-4 px-6">
                                  <div>
                                    <p className="font-bold text-slate-700">{p.date}</p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">{p.slot}</p>
                                  </div>
                                </td>
                                <td className="py-4 px-6">
                                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold text-[10px] uppercase ${
                                    p.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' :
                                    p.status === 'Completed' ? 'bg-blue-50 text-blue-700' :
                                    p.status === 'Cancelled' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                                  }`}>
                                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                    <span>{p.status}</span>
                                  </span>
                                </td>
                                <td className="py-4 px-6">
                                  <div className="space-y-1">
                                    <span className="font-bold text-slate-600 uppercase">{item.payment_method}</span>
                                    {p.utr && (
                                      <p className="font-mono text-[9px] text-purple-700 font-bold bg-purple-50 border border-purple-100 px-1.5 py-0.5 rounded w-max" title="Transaction UTR ID">
                                        UTR: {p.utr}
                                      </p>
                                    )}
                                  </div>
                                </td>
                                <td className="py-4 px-6 text-right space-x-1.5 whitespace-nowrap">
                                  
                                  {/* UTR Verification Action for Admin / Doctors */}
                                  {role !== 'Patient' && item.payment_method === 'UPI' && p.utr && p.status === 'Pending' && (
                                    <button
                                      onClick={() => handleUpdateStatus(item.id, item.concern, 'Approved')}
                                      className="px-2 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold text-[10px] rounded-lg transition-colors cursor-pointer flex items-center gap-1 inline-flex align-middle shadow-sm shadow-purple-600/10"
                                      title="Verify payment and approve slot"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>Verify UTR</span>
                                    </button>
                                  )}

                                  {/* Patient action: Download PDF invoice */}
                                  <button
                                    onClick={() => handleDownloadPDF(item)}
                                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-800 rounded-lg transition-colors cursor-pointer"
                                    title="Download Invoice File"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>

                                  {/* Doctor or Admin action: View detail & prescription write */}
                                  {role !== 'Patient' && (
                                    <button
                                      onClick={() => {
                                        setSelectedAppointment(item);
                                        setRxInput(p.prescription || '');
                                        setNotesInput(p.notes || '');
                                      }}
                                      className="p-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 hover:text-teal-800 rounded-lg transition-colors cursor-pointer"
                                      title="Add Prescriptions & Notes"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  {/* Doctor or Admin action: Approve or Cancel */}
                                  {role !== 'Patient' && p.status === 'Pending' && (
                                    <>
                                      <button
                                        onClick={() => handleUpdateStatus(item.id, item.concern, 'Approved')}
                                        className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-800 rounded-lg transition-colors cursor-pointer"
                                        title="Approve Appointment"
                                      >
                                        <Check className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        onClick={() => handleUpdateStatus(item.id, item.concern, 'Cancelled')}
                                        className="p-1.5 bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800 rounded-lg transition-colors cursor-pointer"
                                        title="Cancel Appointment"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}

                                  {/* Admin Action: Permanent Delete */}
                                  {role === 'Super Admin' && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteBooking(item.id);
                                      }}
                                      className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-800 rounded-lg transition-colors cursor-pointer"
                                      title="Delete permanent"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                </div>

                {/* ============================================================== */}
                {/* CLINICAL TREATMENT & PRESCRIPTION RECORD MODAL (For Doctors) */}
                {/* ============================================================== */}
                <AnimatePresence>
                  {selectedAppointment && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 space-y-5"
                      >
                        <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                          <div>
                            <span className="text-[10px] font-bold text-teal-600 uppercase tracking-widest bg-teal-50 px-2.5 py-0.5 rounded-full">
                              Clinical Record Manager
                            </span>
                            <h4 className="text-lg font-serif font-bold text-slate-800 mt-1">
                              Patient: {selectedAppointment.name}
                            </h4>
                          </div>
                          <button 
                            onClick={() => setSelectedAppointment(null)}
                            className="p-1.5 hover:bg-slate-100 rounded-full text-slate-400"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="space-y-4 text-xs">
                          <div className="grid grid-cols-2 gap-4 text-slate-500">
                            <div>
                              <p className="font-bold text-slate-400">Booking ID:</p>
                              <p className="font-mono text-slate-700 font-bold mt-0.5">{selectedAppointment.booking_id}</p>
                            </div>
                            <div>
                              <p className="font-bold text-slate-400">Phone Contact:</p>
                              <p className="text-slate-700 font-bold mt-0.5">{selectedAppointment.phone}</p>
                            </div>
                            <div>
                              <p className="font-bold text-slate-400">Booking Details:</p>
                              <p className="text-slate-700 font-bold mt-0.5">
                                {parseConcern(selectedAppointment.concern).date} at {parseConcern(selectedAppointment.concern).slot}
                              </p>
                            </div>
                            <div>
                              <p className="font-bold text-slate-400">Payment Selection:</p>
                              <p className="text-slate-700 font-bold mt-0.5 uppercase">{selectedAppointment.payment_method}</p>
                            </div>
                          </div>

                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <p className="font-bold text-slate-400 uppercase tracking-wider text-[9px] mb-1">Patient Raw Complaint:</p>
                            <p className="text-slate-700 font-medium leading-relaxed italic">
                              "{parseConcern(selectedAppointment.concern).cleanConcern || 'No initial concern provided.'}"
                            </p>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500 uppercase">Treatment / Clinical Notes</label>
                            <textarea
                              rows={3}
                              value={notesInput}
                              onChange={(e) => setNotesInput(e.target.value)}
                              placeholder="Describe the medical diagnosis, orthodontic brace state, or neurology status..."
                              className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 transition-all resize-none"
                            />
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-bold text-slate-500 uppercase">Prescription Upload (Clinical Rx Text)</label>
                            <textarea
                              rows={3}
                              value={rxInput}
                              onChange={(e) => setRxInput(e.target.value)}
                              placeholder="E.g., Tab. Sumatriptan 50mg SOS, Tab. Paracetamol 650mg, Oradent mouthwash twice daily..."
                              className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-100 transition-all resize-none"
                            />
                          </div>
                        </div>

                        <div className="pt-2 flex justify-end gap-2.5">
                          <button
                            onClick={() => setSelectedAppointment(null)}
                            className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl font-bold text-slate-600 text-xs transition-all cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleSaveTreatmentDetails}
                            disabled={actionLoading}
                            className="px-5 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer"
                          >
                            {actionLoading ? 'Saving...' : 'Upload & Close File'}
                          </button>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>

              </div>
            )}

          </div>
        )}

      </div>
    </section>
  );
}
