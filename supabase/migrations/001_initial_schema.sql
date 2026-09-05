-- ============================================================
-- KilowattX Database Schema & RLS Policies
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard
-- ============================================================

-- 1. technician_applications
CREATE TABLE IF NOT EXISTS technician_applications (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  specialty TEXT NOT NULL DEFAULT 'Inverter Repair',
  mpesa_number TEXT NOT NULL,
  id_document_name TEXT DEFAULT 'national_id.jpg',
  cert_document_name TEXT DEFAULT 'certification.pdf',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  rejection_reason TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);

-- 2. technicians
CREATE TABLE IF NOT EXISTS technicians (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  specialty TEXT NOT NULL,
  mpesa_number TEXT NOT NULL,
  rating NUMERIC(3,2) DEFAULT 0,
  total_jobs INTEGER DEFAULT 0,
  earnings NUMERIC(12,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. service_requests
CREATE TABLE IF NOT EXISTS service_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL DEFAULT 'Current User',
  technician_id TEXT,
  technician_name TEXT,
  issue_type TEXT NOT NULL,
  issue_icon TEXT DEFAULT '❓',
  description TEXT DEFAULT '',
  estimated_min NUMERIC(10,2) DEFAULT 0,
  estimated_max NUMERIC(10,2) DEFAULT 0,
  quoted_price NUMERIC(10,2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','quoted','accepted','in_progress','completed','approved','disputed')),
  before_photo TEXT,
  after_photo TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ
);

-- 4. notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY DEFAULT ('notif_' || now()::bigint || '_' || substr(md5(random()::text),1,8)),
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('success','error','info','warning')),
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- RLS Policies
-- Enable Row Level Security and allow public/anon access
-- ============================================================

-- technician_applications
ALTER TABLE technician_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert on technician_applications" ON technician_applications;
CREATE POLICY "Allow public insert on technician_applications"
  ON technician_applications FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select on technician_applications" ON technician_applications;
CREATE POLICY "Allow public select on technician_applications"
  ON technician_applications FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public update on technician_applications" ON technician_applications;
CREATE POLICY "Allow public update on technician_applications"
  ON technician_applications FOR UPDATE
  USING (true);

-- technicians
ALTER TABLE technicians ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert on technicians" ON technicians;
CREATE POLICY "Allow public insert on technicians"
  ON technicians FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select on technicians" ON technicians;
CREATE POLICY "Allow public select on technicians"
  ON technicians FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public update on technicians" ON technicians;
CREATE POLICY "Allow public update on technicians"
  ON technicians FOR UPDATE
  USING (true);

DROP POLICY IF EXISTS "Allow public delete on technicians" ON technicians;
CREATE POLICY "Allow public delete on technicians"
  ON technicians FOR DELETE
  USING (true);

-- service_requests
ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert on service_requests" ON service_requests;
CREATE POLICY "Allow public insert on service_requests"
  ON service_requests FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select on service_requests" ON service_requests;
CREATE POLICY "Allow public select on service_requests"
  ON service_requests FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public update on service_requests" ON service_requests;
CREATE POLICY "Allow public update on service_requests"
  ON service_requests FOR UPDATE
  USING (true);

-- notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public insert on notifications" ON notifications;
CREATE POLICY "Allow public insert on notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public select on notifications" ON notifications;
CREATE POLICY "Allow public select on notifications"
  ON notifications FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public update on notifications" ON notifications;
CREATE POLICY "Allow public update on notifications"
  ON notifications FOR UPDATE
  USING (true);

DROP POLICY IF EXISTS "Allow public delete on notifications" ON notifications;
CREATE POLICY "Allow public delete on notifications"
  ON notifications FOR DELETE
  USING (true);

-- ============================================================
-- Enable Realtime for all tables
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE technician_applications;
ALTER PUBLICATION supabase_realtime ADD TABLE technicians;
ALTER PUBLICATION supabase_realtime ADD TABLE service_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
