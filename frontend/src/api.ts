import {
  Candidate,
  Internship,
  InternshipMatch,
  Application,
  AnalyticsSummary,
  GmailStatus,
  DiscoveryScheduleData,
  AuditActivity
} from './types';

const API_BASE = '/api';

export async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    let errorDetail = res.statusText || 'Request failed';
    try {
      const errorJson = await res.json();
      if (Array.isArray(errorJson.detail)) {
        // Format FastAPI validation errors (e.g. [{ loc: ['body', 'code'], msg: 'field required' }])
        errorDetail = errorJson.detail
          .map((item: any) => {
            const loc = Array.isArray(item.loc)
              ? item.loc.filter((l: any) => l !== 'body').join('.')
              : '';
            return loc ? `${loc}: ${item.msg}` : item.msg;
          })
          .join('; ');
      } else if (typeof errorJson.detail === 'string') {
        errorDetail = errorJson.detail;
      } else if (typeof errorJson.message === 'string') {
        errorDetail = errorJson.message;
      } else if (errorJson.detail && typeof errorJson.detail === 'object') {
        errorDetail = JSON.stringify(errorJson.detail);
      }
    } catch {
      // Ignore JSON parse error and fallback to statusText
    }
    throw new Error(errorDetail);
  }

  return res.json();
}

// Candidates API
export const getCandidates = () => fetchJson<Candidate[]>('/candidates/');
export const getPrimaryCandidate = () => fetchJson<Candidate>('/candidates/primary');
export const getCandidate = (id: number) => fetchJson<Candidate>(`/candidates/${id}`);
export const createCandidate = (data: Partial<Candidate>) =>
  fetchJson<Candidate>('/candidates/', { method: 'POST', body: JSON.stringify(data) });
export const updateCandidate = (id: number, data: Partial<Candidate>) =>
  fetchJson<Candidate>(`/candidates/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export async function uploadResumeFile(candidateId: number, file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/candidates/${candidateId}/upload-resume`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    let errorDetail = 'Resume upload failed';
    try {
      const err = await res.json();
      errorDetail = err.detail || errorDetail;
    } catch {
      // ignore
    }
    throw new Error(errorDetail);
  }
  return res.json();
}

// Internships API
export const getInternships = (params?: Record<string, string>) => {
  const query = new URLSearchParams(params).toString();
  return fetchJson<Internship[]>(`/internships/${query ? `?${query}` : ''}`);
};
export const getRecommendedInternships = (candidateId?: number, minScore: number = 0) => {
  const query = new URLSearchParams({
    ...(candidateId ? { candidate_id: String(candidateId) } : {}),
    min_score: String(minScore),
  }).toString();
  return fetchJson<InternshipMatch[]>(`/internships/recommended?${query}`);
};
export const triggerInternshipDiscovery = () =>
  fetchJson<{ status: string; message: string }>('/internships/discover', { method: 'POST' });

// Applications API
export const getApplications = (params?: Record<string, string>) => {
  const query = new URLSearchParams(params).toString();
  return fetchJson<Application[]>(`/applications/${query ? `?${query}` : ''}`);
};
export const createApplication = (data: Partial<Application>) =>
  fetchJson<Application>('/applications/', { method: 'POST', body: JSON.stringify(data) });
export const updateApplication = (id: number, data: Partial<Application>) =>
  fetchJson<Application>(`/applications/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const regenerateEmailDraft = (applicationId: number) =>
  fetchJson<{ status: string; email_subject: string; email_body: string }>(
    `/applications/${applicationId}/generate-email`,
    { method: 'POST' }
  );

// Email Approvals API
export const getPendingApprovals = (candidateId?: number) => {
  const query = candidateId ? `?candidate_id=${candidateId}` : '';
  return fetchJson<Application[]>(`/approvals/pending${query}`);
};
export const approveEmailDraft = (applicationId: number, candidateId: number) =>
  fetchJson<{ status: string; message: string }>(`/approvals/${applicationId}/approve`, {
    method: 'POST',
    body: JSON.stringify({ candidate_id: candidateId, confirmed: true }),
  });
export const rejectEmailDraft = (applicationId: number, reason?: string) =>
  fetchJson<{ status: string; message: string }>(`/approvals/${applicationId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
export const sendApprovedEmail = (applicationId: number) =>
  fetchJson<{ status: string; message: string; gmail_message_id?: string; sent_at?: string }>(
    `/approvals/${applicationId}/send`,
    { method: 'POST' }
  );

// Gmail API
export const getGmailStatus = (candidateId: number) =>
  fetchJson<GmailStatus>(`/gmail/status/${candidateId}`);
export const checkGoogleConfig = () =>
  fetchJson<{
    configured: boolean;
    client_id_set: boolean;
    client_secret_set: boolean;
    redirect_uri: string;
    required_scopes: string[];
  }>('/gmail/config-check');

export const configureGoogleCredentials = (clientId: string, clientSecret: string, redirectUri?: string) => {
  return fetchJson<{ status: string; message: string }>('/gmail/configure-credentials', {
    method: 'POST',
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
    }),
  });
};

export const getAuthUrl = (candidateId: number, redirectUri?: string) => {
  const query = new URLSearchParams({
    candidate_id: String(candidateId),
    ...(redirectUri ? { redirect_uri: redirectUri } : {}),
  }).toString();
  return fetchJson<{ authorization_url: string; state: string }>(`/gmail/auth-url?${query}`);
};

export const exchangeOAuthToken = (code: string, state: string, redirectUri?: string) => {
  return fetchJson<{
    status: string;
    message: string;
    email: string;
    messages_total: number;
    threads_total?: number;
  }>('/gmail/exchange-token', {
    method: 'POST',
    body: JSON.stringify({
      code,
      state,
      redirect_uri: redirectUri,
    }),
  });
};

export const disconnectGmail = (candidateId: number) =>
  fetchJson<{ status: string; message: string }>(`/gmail/disconnect/${candidateId}`, { method: 'POST' });

export const syncRecruiterResponses = (candidateId: number) =>
  fetchJson<{ status: string; message?: string; updated: number }>(`/gmail/sync-responses/${candidateId}`, {
    method: 'POST',
  });

// Analytics API
export const getAnalyticsSummary = (candidateId?: number) => {
  const query = candidateId ? `?candidate_id=${candidateId}` : '';
  return fetchJson<AnalyticsSummary>(`/analytics/summary${query}`);
};
export const getStatusBreakdown = (candidateId?: number) => {
  const query = candidateId ? `?candidate_id=${candidateId}` : '';
  return fetchJson<{ status: string; count: number }[]>(`/analytics/status-breakdown${query}`);
};
export const getDomainBreakdown = () =>
  fetchJson<{ domain: string; count: number }[]>('/analytics/domain-breakdown');
export const getRecentActivity = (candidateId?: number) => {
  const query = candidateId ? `?candidate_id=${candidateId}` : '';
  return fetchJson<AuditActivity[]>(`/analytics/activity${query}`);
};

// Scheduler API
export const getSchedule = () => fetchJson<DiscoveryScheduleData>('/schedule/');
export const updateSchedule = (data: Partial<DiscoveryScheduleData>) =>
  fetchJson<DiscoveryScheduleData>('/schedule/', { method: 'PUT', body: JSON.stringify(data) });
export const triggerScheduledRunNow = () =>
  fetchJson<{ status: string; summary: string; new_found: number; updated: number }>('/schedule/run-now', {
    method: 'POST',
  });
