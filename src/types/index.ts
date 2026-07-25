export type Role = "citizen" | "officer" | "admin";

export type ComplaintStatus =
  | "submitted"
  | "processing"
  | "linked"
  | "resolved"
  | "rejected"
  | "spam";

export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type Priority = "low" | "medium" | "high" | "critical";

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string | null;
  officer_count: number;
  color: string;
  icon: string;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  phone_number: string | null;
  address: string | null;
  role: Role;
  department_id: string | null;
  avatar_url: string | null;
  ward: string | null;
  city: string;
  created_at: string;
  updated_at: string;
}

export interface MasterTicket {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: string;
  department_id: string | null;
  status: TicketStatus;
  priority: Priority;
  impact_score: number;
  affected_citizens_count: number;
  latitude: number | null;
  longitude: number | null;
  location_address: string | null;
  ward: string | null;
  assigned_officer_id: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
  department?: Department;
  assigned_officer?: Pick<Profile, "id" | "full_name"> | null;
  complaint_reports?: ComplaintReport[];
  ai_summaries?: AiSummary[];
  timeline_events?: TimelineEvent[];
}

export interface ComplaintReport {
  id: string;
  report_number: string;
  citizen_id: string;
  master_ticket_id: string | null;
  title: string;
  description: string;
  category: string;
  department_id: string | null;
  status: ComplaintStatus;
  priority: Priority;
  latitude: number | null;
  longitude: number | null;
  location_address: string | null;
  ward: string | null;
  image_url: string | null;
  ai_category: string | null;
  ai_department: string | null;
  ai_confidence_score: number | null;
  ai_severity: string | null;
  ai_is_spam: boolean;
  ai_spam_reason: string | null;
  ai_is_duplicate: boolean;
  ai_summary: string | null;
  created_at: string;
  updated_at: string;
  department?: Department;
  master_ticket?: Pick<MasterTicket, "id" | "ticket_number" | "title" | "status" | "priority"> | null;
}

export interface AiSummary {
  id: string;
  master_ticket_id: string;
  summary_text: string;
  key_issues: string[];
  recommended_action: string | null;
  estimated_resolution_days: number | null;
  urgency_factors: string[];
  generated_at: string;
}

export interface TimelineEvent {
  id: string;
  master_ticket_id: string;
  event_type: string;
  title: string;
  description: string | null;
  actor_id: string | null;
  actor_name: string | null;
  old_status: string | null;
  new_status: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: "info" | "success" | "warning" | "error" | "update";
  related_complaint_id: string | null;
  related_ticket_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface SpamQueueItem {
  id: string;
  complaint_report_id: string;
  reason: string;
  confidence: number | null;
  reviewed: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  action_taken: string | null;
  created_at: string;
  complaint_report?: ComplaintReport;
}
