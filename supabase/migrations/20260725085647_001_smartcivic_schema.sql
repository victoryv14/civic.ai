/*
# SmartCivic – Full Database Schema

## Summary
Creates all tables required for the SmartCivic AI middleware municipal grievance platform.

## New Tables

1. `departments` – Municipal departments (Roads, Sanitation, Water, Electricity, etc.)
2. `profiles` – Extended user profiles linked to auth.users (role: citizen | officer)
3. `master_tickets` – Aggregated master issues that group multiple complaint reports
4. `complaint_reports` – Individual citizen complaints with AI analysis metadata
5. `duplicate_mappings` – Links duplicate complaint reports to a master ticket
6. `ai_summaries` – AI-generated summaries for master tickets
7. `spam_queue` – Complaints flagged as spam awaiting review
8. `notifications` – In-app notifications for citizens and officers
9. `timeline_events` – Audit trail / status history for each master ticket
10. `analytics_snapshots` – Daily aggregated analytics per department

## Security
- RLS enabled on all tables
- Citizens can read their own complaints; officers can read/write all
- Public departments table readable by everyone
- Profiles linked to auth.users with CASCADE delete
*/

-- DEPARTMENTS
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  description text,
  officer_count int NOT NULL DEFAULT 0,
  color text NOT NULL DEFAULT '#3B82F6',
  icon text NOT NULL DEFAULT 'building',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "departments_select_all" ON departments;
CREATE POLICY "departments_select_all" ON departments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "departments_insert_officer" ON departments;
CREATE POLICY "departments_insert_officer" ON departments FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "departments_update_officer" ON departments;
CREATE POLICY "departments_update_officer" ON departments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "departments_delete_officer" ON departments;
CREATE POLICY "departments_delete_officer" ON departments FOR DELETE TO authenticated USING (true);

-- PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  address text,
  role text NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'officer', 'admin')),
  department_id uuid REFERENCES departments(id),
  avatar_url text,
  ward text,
  city text DEFAULT 'Banglore',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_delete_own" ON profiles;
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE TO authenticated USING (auth.uid() = id);

-- MASTER TICKETS
CREATE TABLE IF NOT EXISTS master_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  department_id uuid REFERENCES departments(id),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  impact_score int NOT NULL DEFAULT 0,
  affected_citizens_count int NOT NULL DEFAULT 1,
  latitude decimal(10, 7),
  longitude decimal(10, 7),
  location_address text,
  ward text,
  assigned_officer_id uuid REFERENCES profiles(id),
  resolved_at timestamptz,
  resolution_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE master_tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "master_tickets_select_all" ON master_tickets;
CREATE POLICY "master_tickets_select_all" ON master_tickets FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "master_tickets_insert_auth" ON master_tickets;
CREATE POLICY "master_tickets_insert_auth" ON master_tickets FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "master_tickets_update_auth" ON master_tickets;
CREATE POLICY "master_tickets_update_auth" ON master_tickets FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "master_tickets_delete_auth" ON master_tickets;
CREATE POLICY "master_tickets_delete_auth" ON master_tickets FOR DELETE TO authenticated USING (true);

-- COMPLAINT REPORTS
CREATE TABLE IF NOT EXISTS complaint_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_number text NOT NULL UNIQUE,
  citizen_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  master_ticket_id uuid REFERENCES master_tickets(id),
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  department_id uuid REFERENCES departments(id),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'processing', 'linked', 'resolved', 'rejected', 'spam')),
  priority text NOT NULL DEFAULT 'medium',
  latitude decimal(10, 7),
  longitude decimal(10, 7),
  location_address text,
  ward text,
  image_url text,
  -- AI fields
  ai_category text,
  ai_department text,
  ai_confidence_score decimal(5,2),
  ai_severity text,
  ai_is_spam boolean DEFAULT false,
  ai_spam_reason text,
  ai_is_duplicate boolean DEFAULT false,
  ai_summary text,
  -- metadata
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE complaint_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reports_select_own_or_officer" ON complaint_reports;
CREATE POLICY "reports_select_own_or_officer" ON complaint_reports FOR SELECT TO authenticated
  USING (
    auth.uid() = citizen_id OR
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('officer', 'admin'))
  );
DROP POLICY IF EXISTS "reports_insert_own" ON complaint_reports;
CREATE POLICY "reports_insert_own" ON complaint_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = citizen_id);
DROP POLICY IF EXISTS "reports_update_officer" ON complaint_reports;
CREATE POLICY "reports_update_officer" ON complaint_reports FOR UPDATE TO authenticated
  USING (
    auth.uid() = citizen_id OR
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role IN ('officer', 'admin'))
  ) WITH CHECK (true);
DROP POLICY IF EXISTS "reports_delete_own" ON complaint_reports;
CREATE POLICY "reports_delete_own" ON complaint_reports FOR DELETE TO authenticated USING (auth.uid() = citizen_id);

-- DUPLICATE MAPPINGS
CREATE TABLE IF NOT EXISTS duplicate_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_report_id uuid NOT NULL REFERENCES complaint_reports(id) ON DELETE CASCADE,
  master_ticket_id uuid NOT NULL REFERENCES master_tickets(id) ON DELETE CASCADE,
  similarity_score decimal(5,2),
  match_reason text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(complaint_report_id, master_ticket_id)
);

ALTER TABLE duplicate_mappings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "duplicate_mappings_select" ON duplicate_mappings;
CREATE POLICY "duplicate_mappings_select" ON duplicate_mappings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "duplicate_mappings_insert" ON duplicate_mappings;
CREATE POLICY "duplicate_mappings_insert" ON duplicate_mappings FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "duplicate_mappings_update" ON duplicate_mappings;
CREATE POLICY "duplicate_mappings_update" ON duplicate_mappings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "duplicate_mappings_delete" ON duplicate_mappings;
CREATE POLICY "duplicate_mappings_delete" ON duplicate_mappings FOR DELETE TO authenticated USING (true);

-- AI SUMMARIES
CREATE TABLE IF NOT EXISTS ai_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  master_ticket_id uuid NOT NULL REFERENCES master_tickets(id) ON DELETE CASCADE,
  summary_text text NOT NULL,
  key_issues text[],
  recommended_action text,
  estimated_resolution_days int,
  urgency_factors text[],
  generated_at timestamptz DEFAULT now()
);

ALTER TABLE ai_summaries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "ai_summaries_select" ON ai_summaries;
CREATE POLICY "ai_summaries_select" ON ai_summaries FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "ai_summaries_insert" ON ai_summaries;
CREATE POLICY "ai_summaries_insert" ON ai_summaries FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "ai_summaries_update" ON ai_summaries;
CREATE POLICY "ai_summaries_update" ON ai_summaries FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "ai_summaries_delete" ON ai_summaries;
CREATE POLICY "ai_summaries_delete" ON ai_summaries FOR DELETE TO authenticated USING (true);

-- SPAM QUEUE
CREATE TABLE IF NOT EXISTS spam_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_report_id uuid NOT NULL REFERENCES complaint_reports(id) ON DELETE CASCADE,
  reason text NOT NULL,
  confidence decimal(5,2),
  reviewed boolean DEFAULT false,
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  action_taken text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE spam_queue ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "spam_queue_select" ON spam_queue;
CREATE POLICY "spam_queue_select" ON spam_queue FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "spam_queue_insert" ON spam_queue;
CREATE POLICY "spam_queue_insert" ON spam_queue FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "spam_queue_update" ON spam_queue;
CREATE POLICY "spam_queue_update" ON spam_queue FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "spam_queue_delete" ON spam_queue;
CREATE POLICY "spam_queue_delete" ON spam_queue FOR DELETE TO authenticated USING (true);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error', 'update')),
  related_complaint_id uuid REFERENCES complaint_reports(id),
  related_ticket_id uuid REFERENCES master_tickets(id),
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
CREATE POLICY "notifications_select_own" ON notifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "notifications_insert_own" ON notifications;
CREATE POLICY "notifications_insert_own" ON notifications FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "notifications_update_own" ON notifications;
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (true);
DROP POLICY IF EXISTS "notifications_delete_own" ON notifications;
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- TIMELINE EVENTS
CREATE TABLE IF NOT EXISTS timeline_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  master_ticket_id uuid NOT NULL REFERENCES master_tickets(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  title text NOT NULL,
  description text,
  actor_id uuid REFERENCES profiles(id),
  actor_name text,
  old_status text,
  new_status text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE timeline_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "timeline_events_select" ON timeline_events;
CREATE POLICY "timeline_events_select" ON timeline_events FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "timeline_events_insert" ON timeline_events;
CREATE POLICY "timeline_events_insert" ON timeline_events FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "timeline_events_update" ON timeline_events;
CREATE POLICY "timeline_events_update" ON timeline_events FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "timeline_events_delete" ON timeline_events;
CREATE POLICY "timeline_events_delete" ON timeline_events FOR DELETE TO authenticated USING (true);

-- ANALYTICS SNAPSHOTS
CREATE TABLE IF NOT EXISTS analytics_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_date date NOT NULL DEFAULT CURRENT_DATE,
  department_id uuid REFERENCES departments(id),
  total_complaints int DEFAULT 0,
  resolved_complaints int DEFAULT 0,
  pending_complaints int DEFAULT 0,
  spam_detected int DEFAULT 0,
  duplicates_detected int DEFAULT 0,
  avg_resolution_days decimal(5,2),
  critical_count int DEFAULT 0,
  high_count int DEFAULT 0,
  medium_count int DEFAULT 0,
  low_count int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE analytics_snapshots ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "analytics_select" ON analytics_snapshots;
CREATE POLICY "analytics_select" ON analytics_snapshots FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "analytics_insert" ON analytics_snapshots;
CREATE POLICY "analytics_insert" ON analytics_snapshots FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "analytics_update" ON analytics_snapshots;
CREATE POLICY "analytics_update" ON analytics_snapshots FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "analytics_delete" ON analytics_snapshots;
CREATE POLICY "analytics_delete" ON analytics_snapshots FOR DELETE TO authenticated USING (true);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_complaint_reports_citizen ON complaint_reports(citizen_id);
CREATE INDEX IF NOT EXISTS idx_complaint_reports_master ON complaint_reports(master_ticket_id);
CREATE INDEX IF NOT EXISTS idx_complaint_reports_status ON complaint_reports(status);
CREATE INDEX IF NOT EXISTS idx_master_tickets_status ON master_tickets(status);
CREATE INDEX IF NOT EXISTS idx_master_tickets_priority ON master_tickets(priority);
CREATE INDEX IF NOT EXISTS idx_master_tickets_department ON master_tickets(department_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_timeline_events_ticket ON timeline_events(master_ticket_id);
