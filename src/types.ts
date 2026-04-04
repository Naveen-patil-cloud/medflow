export type UserRole = 'patient' | 'doctor' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;
  photoURL?: string;
  phoneNumber?: string;
  address?: string;
  dob?: string;
  createdAt: string;
  // Doctor fields
  specialization?: string;
  yearsOfExperience?: number;
  licenseNumber?: string;
  clinicName?: string;
  clinicAddress?: string;
  qualifications?: string[];
  certifications?: string[];
  workingHours?: WorkingHours;
  isVerified?: boolean;
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  verificationDocumentURL?: string;
  rejectionReason?: string;
  // Patient fields
  age?: number;
  gender?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  medicalHistory?: MedicalRecord[];
  subscription?: SubscriptionPlan;
  aiChecksCount?: number;
  familyMembers?: FamilyMember[];
  // Management fields
  department?: string;
  employeeId?: string;
  accessLevel?: string;
}

export interface MedicalRecord {
  id: string;
  condition: string;
  date: string;
  doctorName: string;
  notes: string;
}

export interface SubscriptionPlan {
  type: 'free' | 'pro' | 'premium';
  expiresAt?: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  age: number;
  bloodGroup?: string;
}

export interface WorkingHours {
  [key: string]: {
    start: string;
    end: string;
    enabled: boolean;
  };
}

export interface Appointment {
  id?: string;
  patientId: string;
  doctorId: string;
  patientName: string;
  doctorName: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show' | 'rescheduled';
  symptoms?: string;
  isEmergency?: boolean;
  isPriority?: boolean;
  isHomeVisit?: boolean;
  createdAt: string;
  notes?: string;
  doctorNote?: string;
  suggestedTime?: string;
}

export interface Review {
  id?: string;
  patientId: string;
  doctorId: string;
  patientName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Notification {
  id?: string;
  userId: string;
  title: string;
  message: string;
  type: 'appointment_reminder' | 'status_change' | 'admin_message' | 'verification' | 'system';
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface Issue {
  id?: string;
  reportedBy: string;
  reporterName: string;
  reporterRole: UserRole;
  title: string;
  description: string;
  category: 'technical' | 'billing' | 'appointment' | 'complaint' | 'other';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assignedTo?: string;
  assignedName?: string;
  resolution?: string;
  history: IssueHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface IssueHistoryEntry {
  action: string;
  by: string;
  timestamp: string;
  note?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
