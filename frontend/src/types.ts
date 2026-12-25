export interface Candidate {
  id: number;
  name: string;
  email: string;
  phone?: string;
  education?: string;
  university?: string;
  graduation_year?: number;
  status?: string;
  cgpa?: string;
  location?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  skills: string[];
  preferred_domains: string[];
  preferred_locations: string[];
  resume_filename?: string;
  resume_file_path?: string;
  is_primary: boolean;
  is_active: boolean;
  relationship: string;
  created_at: string;
  updated_at: string;
}

export interface Internship {
  id: number;
  title: string;
  company: string;
  location: string;
  work_mode: string;
  domain: string;
  eligibility?: string;
  required_skills: string[];
  duration?: string;
  stipend?: string;
  stipend_type: string;
  deadline?: string;
  posting_date?: string;
  official_apply_url: string;
  source_url?: string;
  source_platform: string;
  description?: string;
  verification_status: string;
  is_active: boolean;
  last_checked_at: string;
  discovered_at: string;
}

export interface InternshipMatch {
  id: number;
  internship_id: number;
  candidate_id: number;
  match_score: number;
  match_reasons: string[];
  missing_skills: string[];
  eligibility_issues: string[];
  recommended_improvements: string[];
  recommendation: string;
  computed_at: string;
  internship?: Internship;
}

export interface Application {
  id: number;
  internship_id: number;
  candidate_id: number;
  status: string;
  applied_via: string;
  recipient_email?: string;
  email_subject?: string;
  email_body?: string;
  resume_attached: boolean;
  resume_attachment_name?: string;
  approved_by_user: boolean;
  approved_at?: string;
  sent_at?: string;
  gmail_message_id?: string;
  recruiter_response?: string;
  interview_date?: string;
  interview_mode?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  internship?: Internship;
}

export interface AnalyticsSummary {
  new_internships: number;
  recommended: number;
  shortlisted: number;
  awaiting_approval: number;
  applied: number;
  responses_received: number;
  interviews_scheduled: number;
}

export interface GmailStatus {
  is_connected: boolean;
  email_address?: string;
  connected_at?: string;
  last_synced_at?: string;
  scopes?: string;
}

export interface DiscoveryScheduleData {
  id: number;
  is_active: boolean;
  cron_expression: string;
  sources: string;
  last_run_at?: string;
  next_run_at?: string;
  last_run_summary?: string;
  new_internships_found: number;
}

export interface AuditActivity {
  id: number;
  action: string;
  target?: string;
  details?: string;
  timestamp: string;
}
