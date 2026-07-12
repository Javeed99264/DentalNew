import { createClient } from '@supabase/supabase-js';

// Read configuration from environment variables, fallback to user's provided credentials
const getEnv = (key: string, fallback: string): string => {
  try {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      // @ts-ignore
      return import.meta.env[key];
    }
  } catch (e) {}
  try {
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      return process.env[key];
    }
  } catch (e) {}
  return fallback;
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL', 'https://eyfzfndswmwxxdpwvfrk.supabase.co');
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY', 'sb_publishable_sg9obW9Fwgaoc8_EnqIzqw_UohM8iQn');

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper function to handle transient network issues or dev server restarts gracefully
async function robustFetch(url: string, options?: RequestInit, retries = 2, delay = 500): Promise<Response> {
  for (let i = 0; i <= retries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.ok) {
        return response;
      }
      throw new Error(`HTTP ${response.status}`);
    } catch (err) {
      if (i === retries) throw err;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error('Fetch failed after retries');
}

export interface AppointmentData {
  name: string;
  phone: string;
  concern?: string;
  booking_id: string;
  payment_method?: string;
}

export interface Schedule {
  id: string; // Suffix/Id
  doctorId: 'neuro' | 'ortho';
  days: string;
  session: string;
  startTime: string;
  endTime: string;
}

export interface Slot {
  id?: string; // e.g. "fixed-1", "fixed-2", "fixed-3", "fixed-4"
  doctorId: 'neuro' | 'ortho';
  date: string; // YYYY-MM-DD
  time: string; // e.g. "11:30 AM"
  enabled: boolean;
  duration: number; // in minutes
}

/**
 * Saves a new patient appointment request into Supabase.
 */
export async function saveAppointment(data: AppointmentData) {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await response.json();
    } catch (error: any) {
      console.warn('Failed to submit appointment via API:', error);
      return { success: false, error };
    }
  }
  try {
    const { error } = await supabase
      .from('appointments')
      .insert([
        {
          name: data.name,
          phone: data.phone,
          concern: data.concern || '',
          booking_id: data.booking_id,
          payment_method: data.payment_method || 'CASH',
        },
      ]);

    if (error) {
      console.error('Supabase save error:', error);
      return { success: false, error };
    }

    return { success: true };
  } catch (error: any) {
    console.error('Failed to submit appointment to Supabase:', error);
    return { success: false, error };
  }
}

/**
 * Fetches all patient appointment requests from Supabase.
 */
export async function getAppointments() {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch('/api/appointments');
      return await response.json();
    } catch (error: any) {
      console.warn('Failed to fetch appointments via API:', error);
      return { success: false, error };
    }
  }
  try {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase fetch error:', error);
      return { success: false, error };
    }

    return { success: true, data };
  } catch (error: any) {
    console.error('Failed to fetch appointments from Supabase:', error);
    return { success: false, error };
  }
}

/**
 * Deletes a patient appointment request from Supabase.
 */
export async function deleteAppointment(id: number) {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch(`/api/appointments/${id}`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error: any) {
      console.warn('Failed to delete appointment via API:', error);
      return { success: false, error };
    }
  }
  try {
    const { error } = await supabase
      .from('appointments')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Supabase delete error:', error);
      return { success: false, error };
    }

    return { success: true };
  } catch (error: any) {
    console.error('Failed to delete appointment from Supabase:', error);
    return { success: false, error };
  }
}

/* ============================================================== */
/* ADMINISTRATIVE CLINICAL SCHEDULES HELPERS */
/* ============================================================== */

/**
 * Fetches all consultation schedules from Supabase.
 */
export async function getSchedules(): Promise<Schedule[]> {
  const defaultSchedules: Schedule[] = [
    {
      id: 'neuro-fixed-1',
      doctorId: 'neuro',
      days: 'Monday - Saturday',
      session: 'Morning Session',
      startTime: '11:30 AM',
      endTime: '02:00 PM'
    },
    {
      id: 'neuro-fixed-2',
      doctorId: 'neuro',
      days: 'Monday - Saturday',
      session: 'Evening Session',
      startTime: '05:00 PM',
      endTime: '08:30 PM'
    },
    {
      id: 'neuro-fixed-3',
      doctorId: 'neuro',
      days: '',
      session: '',
      startTime: '',
      endTime: ''
    },
    {
      id: 'neuro-fixed-4',
      doctorId: 'neuro',
      days: '',
      session: '',
      startTime: '',
      endTime: ''
    },
    {
      id: 'ortho-fixed-1',
      doctorId: 'ortho',
      days: 'Monday - Saturday',
      session: 'Morning Session',
      startTime: '11:30 AM',
      endTime: '02:00 PM'
    },
    {
      id: 'ortho-fixed-2',
      doctorId: 'ortho',
      days: 'Monday - Saturday',
      session: 'Evening Session',
      startTime: '05:00 PM',
      endTime: '08:30 PM'
    },
    {
      id: 'ortho-fixed-3',
      doctorId: 'ortho',
      days: '',
      session: '',
      startTime: '',
      endTime: ''
    },
    {
      id: 'ortho-fixed-4',
      doctorId: 'ortho',
      days: '',
      session: '',
      startTime: '',
      endTime: ''
    }
  ];

  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch('/api/schedules');
      const res = await response.json();
      const fetched: Schedule[] = res.data || [];
      return defaultSchedules.map(def => {
        const found = fetched.find(f => f.id === def.id);
        return found ? found : def;
      });
    } catch (error: any) {
      console.warn('Failed to fetch schedules via API, returning defaults:', error);
      return defaultSchedules;
    }
  }
  try {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('phone', 'ADMIN_SCHEDULE');
      
    if (error) {
      console.error('Failed to fetch schedules:', error);
      return defaultSchedules;
    }
    
    const fetched = (data || []).map(row => {
      try {
        const payload = JSON.parse(row.concern);
        return {
          id: payload.id || row.booking_id.replace('SCHEDULE-', ''),
          doctorId: payload.doctorId || 'neuro',
          days: payload.days || '',
          session: payload.session || '',
          startTime: payload.startTime || '',
          endTime: payload.endTime || ''
        };
      } catch (e) {
        return null;
      }
    }).filter((s): s is Schedule => s !== null);

    return defaultSchedules.map(def => {
      const found = fetched.find(f => f.id === def.id);
      return found ? found : def;
    });
  } catch (err) {
    console.error('Exception in getSchedules:', err);
    return defaultSchedules;
  }
}

/**
 * Saves or updates a schedule in Supabase.
 */
export async function saveSchedule(schedule: Schedule): Promise<boolean> {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(schedule)
      });
      const res = await response.json();
      return !!res.success;
    } catch (error: any) {
      console.warn('Failed to save schedule via API:', error);
      return false;
    }
  }
  try {
    const bookingId = `SCHEDULE-${schedule.doctorId}-${schedule.id}`;
    const concernPayload = JSON.stringify({
      type: 'schedule',
      id: schedule.id,
      doctorId: schedule.doctorId,
      days: schedule.days,
      session: schedule.session,
      startTime: schedule.startTime,
      endTime: schedule.endTime
    });
    
    // Check if it already exists to do upsert or insert
    const { data, error: selectError } = await supabase
      .from('appointments')
      .select('id')
      .eq('booking_id', bookingId);
      
    if (selectError) throw selectError;
    
    if (data && data.length > 0) {
      const { error: updateError } = await supabase
        .from('appointments')
        .update({
          concern: concernPayload,
          name: schedule.doctorId === 'neuro' ? 'Dr. Rajib Dutta' : 'Dr. Swatilekha Roy Sarkar'
        })
        .eq('booking_id', bookingId);
        if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase
        .from('appointments')
        .insert([
          {
            name: schedule.doctorId === 'neuro' ? 'Dr. Rajib Dutta' : 'Dr. Swatilekha Roy Sarkar',
            phone: 'ADMIN_SCHEDULE',
            booking_id: bookingId,
            concern: concernPayload,
            payment_method: 'CASH'
          }
        ]);
        if (insertError) throw insertError;
    }
    return true;
  } catch (err) {
    console.error('Failed to save schedule:', err);
    return false;
  }
}

/**
 * Deletes a schedule from Supabase.
 */
export async function deleteSchedule(doctorId: 'neuro' | 'ortho', id: string): Promise<boolean> {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch(`/api/schedules/${doctorId}/${id}`, {
        method: 'DELETE'
      });
      const res = await response.json();
      return !!res.success;
    } catch (error: any) {
      console.warn('Failed to delete schedule via API:', error);
      return false;
    }
  }
  try {
    let cleanId = id;
    if (id.startsWith('neuro-')) {
      cleanId = id.replace('neuro-', '');
    } else if (id.startsWith('ortho-')) {
      cleanId = id.replace('ortho-', '');
    }
    
    const bookingIds = [
      `SCHEDULE-${doctorId}-${cleanId}`,
      `SCHEDULE-${doctorId}-${id}`
    ];
    
    console.log('deleteSchedule bookingIds:', bookingIds);
    
    let anyError = false;
    for (const bId of bookingIds) {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('booking_id', bId);
      if (error) {
        anyError = true;
        console.error(`Error deleting schedule booking_id ${bId}:`, error);
      }
    }
    return !anyError;
  } catch (err) {
    console.error('Failed to delete schedule:', err);
    return false;
  }
}

/* ============================================================== */
/* ADMINISTRATIVE TIME SLOTS HELPERS & AUTO-GENERATION */
/* ============================================================== */

export async function getSlotDuration(doctorId: 'neuro' | 'ortho'): Promise<number> {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch(`/api/duration?doctorId=${doctorId}`);
      const res = await response.json();
      return res.duration || 30;
    } catch (error) {
      console.warn('Failed to fetch slot duration via API:', error);
      return 30;
    }
  }
  try {
    const bookingId = `DURATION-${doctorId}`;
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('booking_id', bookingId)
      .eq('phone', 'ADMIN_DURATION');
    if (error) throw error;
    if (data && data.length > 0) {
      const payload = JSON.parse(data[0].concern);
      return payload.duration || 30;
    }
    return 30;
  } catch (err) {
    console.error('Failed to get slot duration:', err);
    return 30;
  }
}

export async function saveSlotDuration(doctorId: 'neuro' | 'ortho', duration: number): Promise<boolean> {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch('/api/duration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doctorId, duration })
      });
      const res = await response.json();
      return !!res.success;
    } catch (error) {
      console.warn('Failed to save slot duration via API:', error);
      return false;
    }
  }
  try {
    const bookingId = `DURATION-${doctorId}`;
    const concernPayload = JSON.stringify({ type: 'duration', doctorId, duration });
    
    const { data, error: selectError } = await supabase
      .from('appointments')
      .select('id')
      .eq('booking_id', bookingId);
    if (selectError) throw selectError;
    
    if (data && data.length > 0) {
      const { error: updateError } = await supabase
         .from('appointments')
         .update({ concern: concernPayload })
         .eq('booking_id', bookingId);
      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase
        .from('appointments')
        .insert([{
          name: 'Slot Duration Config',
          phone: 'ADMIN_DURATION',
          booking_id: bookingId,
          concern: concernPayload,
          payment_method: 'CASH'
        }]);
      if (insertError) throw insertError;
    }
    return true;
  } catch (err) {
    console.error('Failed to save slot duration:', err);
    return false;
  }
}

export async function saveSlotOverride(doctorId: 'neuro' | 'ortho', date: string, time: string, enabled: boolean): Promise<boolean> {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch('/api/overrides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doctorId, date, time, enabled })
      });
      const res = await response.json();
      return !!res.success;
    } catch (error) {
      console.warn('Failed to save slot override via API:', error);
      return false;
    }
  }
  try {
    const timeClean = time.trim();
    const bookingId = `OVERRIDE-${doctorId}-${date}-${timeClean.replace(/\s+/g, '_')}`;
    const concernPayload = JSON.stringify({
      type: 'override',
      doctorId,
      date,
      time: timeClean,
      enabled
    });
    
    const { data, error: selectError } = await supabase
      .from('appointments')
      .select('id')
      .eq('booking_id', bookingId);
    if (selectError) throw selectError;
    
    if (data && data.length > 0) {
      const { error: updateError } = await supabase
         .from('appointments')
         .update({ concern: concernPayload })
         .eq('booking_id', bookingId);
      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase
        .from('appointments')
        .insert([{
          name: 'Slot Override Config',
          phone: 'ADMIN_OVERRIDE',
          booking_id: bookingId,
          concern: concernPayload,
          payment_method: 'CASH'
        }]);
      if (insertError) throw insertError;
    }
    return true;
  } catch (err) {
    console.error('Failed to save slot override:', err);
    return false;
  }
}

export async function getSlotOverridesForDate(doctorId: 'neuro' | 'ortho', date: string): Promise<{ time: string, enabled: boolean }[]> {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch(`/api/overrides?doctorId=${doctorId}&date=${date}`);
      const res = await response.json();
      return res.data || [];
    } catch (error) {
      console.warn('Failed to fetch slot overrides via API:', error);
      return [];
    }
  }
  try {
    const prefix = `OVERRIDE-${doctorId}-${date}-`;
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('phone', 'ADMIN_OVERRIDE')
      .like('booking_id', `${prefix}%`);
    if (error) throw error;
    
    return (data || []).map(row => {
      try {
        const payload = JSON.parse(row.concern);
        return {
          time: payload.time || '',
          enabled: payload.enabled !== false
        };
      } catch (e) {
        return null;
      }
    }).filter((o): o is { time: string, enabled: boolean } => o !== null);
  } catch (err) {
    console.error('Failed to get slot overrides:', err);
    return [];
  }
}

export function groupSchedulesBySessionType(schedules: Schedule[]): Schedule[] {
  const groups: { [type: string]: Schedule[] } = {};
  schedules.forEach(s => {
    const name = s.session.trim().toLowerCase();
    let type = 'Evening Session';
    if (name.includes('morning')) {
      type = 'Morning Session';
    } else if (name.includes('afternoon')) {
      type = 'Afternoon Session';
    } else if (name.includes('evening')) {
      type = 'Evening Session';
    } else {
      type = s.session.trim();
    }
    if (!groups[type]) {
      groups[type] = [];
    }
    groups[type].push(s);
  });

  const result: Schedule[] = [];
  for (const [type, list] of Object.entries(groups)) {
    if (list.length === 1) {
      result.push(list[0]);
    } else {
      const sorted = [...list].sort((a, b) => {
        const daysA = a.days.toLowerCase().replace(/\s+/g, '');
        const daysB = b.days.toLowerCase().replace(/\s+/g, '');
        
        const getScore = (d: string) => {
          if (d === 'monday-saturday' || d === 'monsat' || d === 'monday-sunday' || d === 'monsun' || d === 'everyday') {
            return 1;
          }
          if (d.includes('mon') && d.includes('fri')) {
            return 2;
          }
          return 3;
        };
        
        return getScore(daysB) - getScore(daysA);
      });
      result.push(sorted[0]);
    }
  }
  return result;
}

/**
 * Fetches all custom slots for a specific date and doctor from Supabase.
 * Automatically generates slots based on weekly Consultation Schedule and applies manual overrides.
 */
export async function getSlotsForDate(doctorId: 'neuro' | 'ortho', date: string): Promise<Slot[]> {
  try {
    // 1. Get slot duration for this doctor
    const duration = await getSlotDuration(doctorId);
    
    // 2. Get schedules for this doctor
    const schedules = await getSchedules();
    const docSchedules = schedules.filter(s => s.doctorId === doctorId);
    
    // Filter schedules that match the day of week of this date
    // And make sure schedule is complete (non-empty fields)
    const rawActiveSchedules = docSchedules.filter(s => 
      s.days && s.session && s.startTime && s.endTime &&
      matchesDays(s.days, date)
    );
    
    const activeSchedules = groupSchedulesBySessionType(rawActiveSchedules);
    
    // 3. Generate slots dynamically from the matching schedules
    const generatedSlots: Slot[] = [];
    const seenTimes = new Set<string>();
    
    activeSchedules.forEach(sched => {
      const times = generateSlotsFromSchedule(sched.startTime, sched.endTime, duration);
      times.forEach((time, index) => {
        const normalizedTime = time.trim().toLowerCase();
        if (!seenTimes.has(normalizedTime)) {
          seenTimes.add(normalizedTime);
          generatedSlots.push({
            id: `gen-${sched.id}-${index}-${time.replace(/\s+/g, '_')}`,
            doctorId,
            date,
            time,
            enabled: true,
            duration
          });
        }
      });
    });
    
    // 4. Load overrides for this doctor and date
    const overrides = await getSlotOverridesForDate(doctorId, date);
    
    // 5. Apply overrides (override enabled field, and if override has a time not in generated slots, append it)
    overrides.forEach(over => {
      const existingSlot = generatedSlots.find(s => s.time.trim().toLowerCase() === over.time.trim().toLowerCase());
      if (existingSlot) {
        existingSlot.enabled = over.enabled;
      } else {
        generatedSlots.push({
          id: `override-${over.time.replace(/\s+/g, '_')}`,
          doctorId,
          date,
          time: over.time,
          enabled: over.enabled,
          duration
        });
      }
    });
    
    // Sort chronologically by time
    generatedSlots.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
    
    return generatedSlots;
  } catch (err) {
    console.error('Error generating and fetching slots for date:', err);
    return [];
  }
}

/**
 * Saves or updates a time slot in Supabase.
 */
export async function saveSlot(slot: Slot): Promise<boolean> {
  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch('/api/slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slot)
      });
      const res = await response.json();
      return !!res.success;
    } catch (error: any) {
      console.warn('Failed to save slot via API:', error);
      return false;
    }
  }
  try {
    const slotId = slot.id || 'fixed-1';
    const bookingId = `SLOT-${slot.doctorId}-${slot.date}-${slotId}`;
    const concernPayload = JSON.stringify({
      type: 'slot',
      id: slotId,
      doctorId: slot.doctorId,
      date: slot.date,
      time: slot.time,
      enabled: slot.enabled,
      duration: slot.duration
    });
    
    const { data, error: selectError } = await supabase
      .from('appointments')
      .select('id')
      .eq('booking_id', bookingId);
      
    if (selectError) throw selectError;
    
    if (data && data.length > 0) {
      const { error: updateError } = await supabase
        .from('appointments')
        .update({
          concern: concernPayload
        })
        .eq('booking_id', bookingId);
      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase
        .from('appointments')
        .insert([
          {
            name: 'Slot Settings',
            phone: 'ADMIN_SLOT',
            booking_id: bookingId,
            concern: concernPayload,
            payment_method: 'CASH'
          }
        ]);
      if (insertError) throw insertError;
    }
    return true;
  } catch (err) {
    console.error('Failed to save slot:', err);
    return false;
  }
}

/**
 * Deletes a specific time slot from Supabase.
 */
export async function deleteSlot(doctorId: 'neuro' | 'ortho', date: string, time: string): Promise<boolean> {
  const timeClean = time.trim();
  const generatedBookingId = `SLOT-${doctorId}-${date}-${timeClean.replace(/\s+/g, '_')}`;

  console.log('1. DELETE CLICKED');
  console.log('2. doctorId:', doctorId);
  console.log('3. date:', date);
  console.log('4. time:', time);
  console.log('5. booking_id being generated:', generatedBookingId);

  if (typeof window !== 'undefined') {
    try {
      const response = await robustFetch(`/api/slots/${doctorId}/${date}/${encodeURIComponent(time)}`, {
        method: 'DELETE'
      });
      const res = await response.json();
      
      console.log('6. The Supabase delete response:', res);
      console.log('7. The Supabase error (if any):', res.success ? null : 'Failed to delete');
      console.log('8. The number of rows deleted:', res.success ? 1 : 0);

      return !!res.success;
    } catch (error: any) {
      console.warn('Failed to delete slot via API:', error);
      console.log('6. The Supabase delete response:', null);
      console.log('7. The Supabase error (if any):', error);
      console.log('8. The number of rows deleted:', 0);
      return false;
    }
  }
  try {
    const bookingIds = [
      `SLOT-${doctorId}-${date}-${timeClean.replace(/\s+/g, '_')}`,
      `SLOT-${doctorId}-${date}-${timeClean}`,
      `SLOT-${doctorId}-${date}-${timeClean.replace(/\s+/g, ' ')}`
    ];
    
    console.log('deleteSlot bookingIds:', bookingIds);
    
    let anyError = false;
    for (const bId of bookingIds) {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('booking_id', bId);
      if (error) {
        anyError = true;
        console.error(`Error deleting slot booking_id ${bId}:`, error);
      }
    }
    return !anyError;
  } catch (err: any) {
    console.error('Failed to delete slot:', err);
    return false;
  }
}

/* ============================================================== */
/* SCHEDULE AND SLOT PARSING UTILITIES */
/* ============================================================== */

export function timeToMinutes(timeStr: string): number {
  const match = timeStr.trim().match(/^(\d+):(\d+)\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = parseInt(match[1]);
  const minutes = parseInt(match[2]);
  const ampm = match[3].toUpperCase();
  
  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  
  return hours * 60 + minutes;
}

export function minutesToTime(mins: number): string {
  let hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  
  if (hours > 12) hours -= 12;
  if (hours === 0) hours = 12;
  
  const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  return `${hours}:${minStr} ${ampm}`;
}

export function generateSlotsFromSchedule(startTimeStr: string, endTimeStr: string, durationMinutes: number = 30): string[] {
  const startMins = timeToMinutes(startTimeStr);
  const endMins = timeToMinutes(endTimeStr);
  if (startMins >= endMins) return [];
  
  const slots: string[] = [];
  for (let m = startMins; m < endMins; m += durationMinutes) {
    slots.push(minutesToTime(m));
  }
  return slots;
}

export function matchesDays(daysStr: string, dateStr: string): boolean {
  const dateObj = new Date(dateStr);
  if (isNaN(dateObj.getTime())) return false;
  
  const parts = dateStr.split('-');
  const localDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  const dayIdx = localDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
  
  const daysLower = daysStr.toLowerCase().replace(/\s+/g, '');
  const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const dayName = dayNames[dayIdx];
  const shortDayName = dayName.slice(0, 3);
  
  // Direct checks
  if (daysLower.includes(dayName) || daysLower.includes(shortDayName)) return true;
  
  // Range checks: e.g. "monday–friday" or "mon–fri"
  const cleanDays = daysStr.toLowerCase().replace(/–/g, '-').replace(/—/g, '-').replace(/\s+/g, '');
  
  const ranges = cleanDays.split(',');
  for (const range of ranges) {
    if (range.includes('-')) {
      const [startDay, endDay] = range.split('-');
      const startIdx = getDayIndex(startDay);
      const endIdx = getDayIndex(endDay);
      if (startIdx !== -1 && endIdx !== -1) {
        if (startIdx <= endIdx) {
          if (dayIdx >= startIdx && dayIdx <= endIdx) return true;
        } else {
          if (dayIdx >= startIdx || dayIdx <= endIdx) return true;
        }
      }
    }
  }
  
  return false;
}

function getDayIndex(str: string): number {
  const s = str.trim().toLowerCase();
  if (s.startsWith('sun')) return 0;
  if (s.startsWith('mon')) return 1;
  if (s.startsWith('tue')) return 2;
  if (s.startsWith('wed')) return 3;
  if (s.startsWith('thu')) return 4;
  if (s.startsWith('fri')) return 5;
  if (s.startsWith('sat')) return 6;
  return -1;
}
