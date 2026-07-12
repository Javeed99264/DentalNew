export type UserRole = 'Super Admin' | 'Neurologist' | 'Orthodontist' | 'Patient';

export interface DoctorProfile {
  id: 'neuro' | 'ortho';
  name: string;
  title: string;
  specialization: string;
  degrees: string[];
  experience: string;
  regNumber?: string;
  consultationFee: number;
  timings: string;
  achievements: string[];
  memberships: string[];
  awards: string[];
  photo: string;
  googleMapUrl: string;
}

export interface Appointment {
  id: number;
  booking_id: string;
  name: string;
  phone: string;
  concern: string; // Will store serialized booking info securely: Doctor, Slot, Status, Fee, Treatment Notes, Prescriptions
  payment_method: 'UPI' | 'CASH';
  created_at: string;
  status?: 'Pending' | 'Approved' | 'Completed' | 'Cancelled';
  doctor?: 'neuro' | 'ortho';
  slotDate?: string;
  slotTime?: string;
  prescription?: string;
  treatmentNotes?: string;
}

export interface BlogPost {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  category: 'Neurology' | 'Orthodontics' | 'General Health' | 'Wellness';
  author: string;
  date: string;
  readTime: string;
  imageUrl: string;
  slug: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  category: 'Clinic' | 'Equipment' | 'Treatment' | 'Certificates';
  imageUrl: string;
}

export interface Testimonial {
  id: number;
  name: string;
  role: string;
  rating: number;
  text: string;
  date: string;
}
