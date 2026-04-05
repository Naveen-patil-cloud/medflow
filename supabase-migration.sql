-- ============================================================
-- MedFlow Supabase Migration
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  "displayName" TEXT,
  "firstName" TEXT,
  "lastName" TEXT,
  role TEXT NOT NULL DEFAULT 'patient',
  "photoURL" TEXT,
  "phoneNumber" TEXT,
  address TEXT,
  dob TEXT,
  "createdAt" TEXT,
  specialization TEXT,
  "yearsOfExperience" INTEGER,
  "licenseNumber" TEXT,
  "clinicName" TEXT,
  "clinicAddress" TEXT,
  qualifications JSONB DEFAULT '[]',
  certifications JSONB DEFAULT '[]',
  "workingHours" JSONB,
  "isVerified" BOOLEAN DEFAULT FALSE,
  "verificationStatus" TEXT DEFAULT 'pending',
  "verificationDocumentURL" TEXT,
  "rejectionReason" TEXT,
  age INTEGER,
  gender TEXT,
  "bloodGroup" TEXT,
  "emergencyContact" TEXT,
  "medicalHistory" JSONB DEFAULT '[]',
  subscription JSONB DEFAULT '{"type": "free"}',
  "aiChecksCount" INTEGER DEFAULT 0,
  "familyMembers" JSONB DEFAULT '[]',
  department TEXT,
  "employeeId" TEXT,
  "accessLevel" TEXT
);

-- 2. APPOINTMENTS TABLE
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "patientId" TEXT NOT NULL,
  "doctorId" TEXT NOT NULL,
  "patientName" TEXT,
  "doctorName" TEXT,
  date TEXT,
  "startTime" TEXT,
  "endTime" TEXT,
  status TEXT DEFAULT 'pending',
  symptoms TEXT,
  "isEmergency" BOOLEAN DEFAULT FALSE,
  "isPriority" BOOLEAN DEFAULT FALSE,
  "isHomeVisit" BOOLEAN DEFAULT FALSE,
  "createdAt" TEXT,
  notes TEXT,
  "doctorNote" TEXT,
  "suggestedTime" TEXT
);

-- 3. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "patientId" TEXT NOT NULL,
  "doctorId" TEXT NOT NULL,
  "patientName" TEXT,
  rating INTEGER,
  comment TEXT,
  "createdAt" TEXT
);

-- 4. NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" TEXT NOT NULL,
  title TEXT,
  message TEXT,
  type TEXT,
  read BOOLEAN DEFAULT FALSE,
  "createdAt" TEXT,
  link TEXT
);

-- 5. ISSUES TABLE
CREATE TABLE IF NOT EXISTS issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "reportedBy" TEXT NOT NULL,
  "reporterName" TEXT,
  "reporterRole" TEXT,
  title TEXT,
  description TEXT,
  category TEXT DEFAULT 'other',
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'open',
  "assignedTo" TEXT,
  "assignedName" TEXT,
  resolution TEXT,
  history JSONB DEFAULT '[]',
  "createdAt" TEXT,
  "updatedAt" TEXT
);

-- 6. AVAILABILITY TABLE
CREATE TABLE IF NOT EXISTS availability (
  "doctorId" TEXT PRIMARY KEY,
  slots JSONB DEFAULT '{}',
  "updatedAt" TEXT
);

-- DISABLE ROW LEVEL SECURITY (Firebase Auth handles access control)
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE appointments DISABLE ROW LEVEL SECURITY;
ALTER TABLE reviews DISABLE ROW LEVEL SECURITY;
ALTER TABLE notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE issues DISABLE ROW LEVEL SECURITY;
ALTER TABLE availability DISABLE ROW LEVEL SECURITY;

-- ENABLE REALTIME
ALTER PUBLICATION supabase_realtime ADD TABLE users;
ALTER PUBLICATION supabase_realtime ADD TABLE appointments;
ALTER PUBLICATION supabase_realtime ADD TABLE reviews;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE issues;
ALTER PUBLICATION supabase_realtime ADD TABLE availability;

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments ("patientId");
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments ("doctorId");
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications ("userId");
CREATE INDEX IF NOT EXISTS idx_issues_status ON issues (status);
