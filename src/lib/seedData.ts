import { db, doc, setDoc } from '../firebase';

const doctors = [
  {
    uid: 'doc1',
    displayName: 'Sarah Johnson',
    email: 'sarah.j@medflow.ai',
    role: 'doctor',
    specialization: 'Cardiologist',
    yearsOfExperience: 15,
    isVerified: true,
    verificationStatus: 'approved',
    clinicName: 'Heart Care Center',
    clinicAddress: '123 Medical Plaza, New York, NY',
    qualifications: ['MBBS', 'MD Cardiology'],
    certifications: ['Board Certified Cardiologist'],
    photoURL: 'https://images.unsplash.com/photo-1559839734-2b71f153678f?auto=format&fit=crop&q=80&w=200',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'doc2',
    displayName: 'Michael Chen',
    email: 'm.chen@medflow.ai',
    role: 'doctor',
    specialization: 'Dermatologist',
    yearsOfExperience: 8,
    isVerified: true,
    verificationStatus: 'approved',
    clinicName: 'Skin & Laser Clinic',
    clinicAddress: '456 Wellness Ave, San Francisco, CA',
    qualifications: ['MBBS', 'MD Dermatology'],
    certifications: ['Certified Dermatologist'],
    photoURL: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&q=80&w=200',
    createdAt: new Date().toISOString()
  },
  {
    uid: 'doc3',
    displayName: 'Elena Rodriguez',
    email: 'e.rodriguez@medflow.ai',
    role: 'doctor',
    specialization: 'Pediatrician',
    yearsOfExperience: 12,
    isVerified: true,
    verificationStatus: 'approved',
    clinicName: 'Kids Health Hub',
    clinicAddress: '789 Family St, Miami, FL',
    qualifications: ['MBBS', 'MD Pediatrics'],
    certifications: ['Board Certified Pediatrician'],
    photoURL: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&q=80&w=200',
    createdAt: new Date().toISOString()
  }
];

export const seedDoctors = async () => {
  for (const doctor of doctors) {
    await setDoc(doc(db, 'users', doctor.uid), doctor);
  }
  console.log('Doctors seeded successfully');
};
