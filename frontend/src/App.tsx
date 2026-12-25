import React, { useState, useEffect } from 'react';
import {
  Candidate,
  Internship,
  InternshipMatch,
  Application,
  AnalyticsSummary,
  GmailStatus,
  DiscoveryScheduleData,
  AuditActivity,
} from './types';
import * as api from './api';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Overview } from './pages/Overview';
import { Discover } from './pages/Discover';
import { Recommended } from './pages/Recommended';
import { ResumeManager } from './pages/ResumeManager';
import { ApprovalCentre } from './pages/ApprovalCentre';
import { GmailConnect } from './pages/GmailConnect';
import { Applications } from './pages/Applications';
import { ScheduleSettings } from './pages/ScheduleSettings';
import { FriendsContacts } from './pages/FriendsContacts';

export const App: React.FC = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [activeCandidate, setActiveCandidate] = useState<Candidate | null>(null);
  const [internships, setInternships] = useState<Internship[]>([]);
  const [matches, setMatches] = useState<InternshipMatch[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary>({
    new_internships: 0,
    recommended: 0,
    shortlisted: 0,
    awaiting_approval: 0,
    applied: 0,
    responses_received: 0,
    interviews_scheduled: 0,
  });
  const [statusBreakdown, setStatusBreakdown] = useState<{ status: string; count: number }[]>([]);
  const [domainBreakdown, setDomainBreakdown] = useState<{ domain: string; count: number }[]>([]);
  const [activities, setActivities] = useState<AuditActivity[]>([]);
  const [gmailStatus, setGmailStatus] = useState<GmailStatus | null>(null);
  const [schedule, setSchedule] = useState<DiscoveryScheduleData | null>(null);

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [loading, setLoading] = useState<boolean>(true);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Check for Google OAuth callback in URL parameters
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const error = params.get('error');
    const errorDescription = params.get('error_description');

    if (error) {
      const errorMsg = errorDescription ? `${error}: ${errorDescription}` : `Google OAuth canceled or denied (${error})`;
      window.history.replaceState({}, document.title, window.location.pathname.replace('/gmail-callback', '') || '/');
      setGlobalError(`Google OAuth error: ${errorMsg}`);
      setActiveTab('gmail');
      return;
    }

    if (code && state) {
      const redirectUri = `${window.location.origin}/gmail-callback`;
      // Clean query parameters from URL immediately to prevent re-triggering on page refresh
      window.history.replaceState({}, document.title, window.location.pathname.replace('/gmail-callback', '') || '/');
      
      api
        .exchangeOAuthToken(code, state, redirectUri)
        .then((res) => {
          setActiveTab('gmail');
          loadData();
          alert(`Gmail connected successfully for ${res.email}!`);
        })
        .catch((err: any) => {
          setGlobalError(`Google OAuth connection failed: ${err.message}`);
          setActiveTab('gmail');
        });
    }
  }, []);

  const loadData = async () => {
    setLoading(true);
    setGlobalError(null);
    try {
      // 1. Fetch Candidates
      const cands = await api.getCandidates();
      setCandidates(cands);
      const primary = cands.find((c) => c.is_primary) || cands[0] || null;
      const currentCand = activeCandidate || primary;
      setActiveCandidate(currentCand);

      // 2. Fetch Internships
      const internList = await api.getInternships();
      setInternships(internList);

      // 3. If Candidate available, fetch specific data
      if (currentCand) {
        const [matchList, appList, sumData, statData, domData, actData, gStatus, schedData] =
          await Promise.all([
            api.getRecommendedInternships(currentCand.id),
            api.getApplications({ candidate_id: String(currentCand.id) }),
            api.getAnalyticsSummary(currentCand.id),
            api.getStatusBreakdown(currentCand.id),
            api.getDomainBreakdown(),
            api.getRecentActivity(currentCand.id),
            api.getGmailStatus(currentCand.id).catch(() => ({ is_connected: false })),
            api.getSchedule().catch(() => null),
          ]);

        setMatches(matchList);
        setApplications(appList);
        setSummary(sumData);
        setStatusBreakdown(statData);
        setDomainBreakdown(domData);
        setActivities(actData);
        setGmailStatus(gStatus);
        setSchedule(schedData);
      }
    } catch (err: any) {
      console.error('Failed to load application data:', err);
      setGlobalError(err.message || 'Error connecting to YC AI backend server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // When candidate is switched
  const handleSelectCandidate = async (newCand: Candidate) => {
    setActiveCandidate(newCand);
    setLoading(true);
    try {
      const [matchList, appList, sumData, statData, actData, gStatus] = await Promise.all([
        api.getRecommendedInternships(newCand.id),
        api.getApplications({ candidate_id: String(newCand.id) }),
        api.getAnalyticsSummary(newCand.id),
        api.getStatusBreakdown(newCand.id),
        api.getRecentActivity(newCand.id),
        api.getGmailStatus(newCand.id).catch(() => ({ is_connected: false })),
      ]);
      setMatches(matchList);
      setApplications(appList);
      setSummary(sumData);
      setStatusBreakdown(statData);
      setActivities(actData);
      setGmailStatus(gStatus);
    } finally {
      setLoading(false);
    }
  };

  // Actions
  const handleShortlist = async (internshipId: number) => {
    if (!activeCandidate) return;
    await api.createApplication({
      candidate_id: activeCandidate.id,
      internship_id: internshipId,
      status: 'Awaiting Approval',
    });
    await loadData();
  };

  const handleUpdateCandidate = async (data: Partial<Candidate>) => {
    if (!activeCandidate) return;
    const updated = await api.updateCandidate(activeCandidate.id, data);
    setActiveCandidate(updated);
    await loadData();
  };

  const handleUploadResume = async (file: File) => {
    if (!activeCandidate) return;
    const res = await api.uploadResumeFile(activeCandidate.id, file);
    await loadData();
    return res;
  };

  const handleApproveDraft = async (appId: number) => {
    if (!activeCandidate) return;
    await api.approveEmailDraft(appId, activeCandidate.id);
    await loadData();
  };

  const handleRejectDraft = async (appId: number, reason?: string) => {
    await api.rejectEmailDraft(appId, reason);
    await loadData();
  };

  const handleSendApprovedEmail = async (appId: number) => {
    await api.sendApprovedEmail(appId);
    await loadData();
  };

  const handleUpdateApplication = async (appId: number, data: Partial<Application>) => {
    await api.updateApplication(appId, data);
    await loadData();
  };

  const handleRegenerateDraft = async (appId: number) => {
    await api.regenerateEmailDraft(appId);
    await loadData();
  };

  const handleCreateCandidate = async (data: Partial<Candidate>) => {
    const created = await api.createCandidate(data);
    await loadData();
    setActiveCandidate(created);
  };

  const handleTriggerDiscovery = async () => {
    await api.triggerInternshipDiscovery();
    await loadData();
  };

  const pendingApprovalsCount = applications.filter(
    (a) =>
      a.status === 'Awaiting Approval' ||
      a.status === 'Draft Created' ||
      (a.status === 'Approved' && !a.sent_at)
  ).length;

  const recommendedCount = matches.filter((m) => m.match_score >= 60).length;

  if (loading && !activeCandidate) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-950 text-white">
        <div className="text-center space-y-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent mx-auto" />
          <h2 className="text-base font-bold text-slate-200">Starting YC AI Engine...</h2>
          <p className="text-xs text-slate-400">Loading verified candidate profile & internship feeds</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation */}
      <Navbar
        candidates={candidates}
        activeCandidate={activeCandidate}
        onSelectCandidate={handleSelectCandidate}
        gmailStatus={gmailStatus}
        pendingApprovalsCount={pendingApprovalsCount}
      />

      <div className="flex flex-1">
        {/* Left Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          pendingApprovalsCount={pendingApprovalsCount}
          recommendedCount={recommendedCount}
        />

        {/* Main Content Pane */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {globalError && (
            <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-950/20 p-4 text-xs font-semibold text-rose-300">
              {globalError}
            </div>
          )}

          {activeCandidate && (
            <>
              {activeTab === 'overview' && (
                <Overview
                  candidate={activeCandidate}
                  summary={summary}
                  statusBreakdown={statusBreakdown}
                  domainBreakdown={domainBreakdown}
                  activities={activities}
                  onTriggerDiscovery={handleTriggerDiscovery}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'discover' && (
                <Discover
                  internships={internships}
                  candidate={activeCandidate}
                  onShortlist={handleShortlist}
                  onNavigateToDraft={() => setActiveTab('approvals')}
                />
              )}

              {activeTab === 'recommended' && (
                <Recommended
                  matches={matches}
                  candidate={activeCandidate}
                  onShortlist={handleShortlist}
                  onNavigateToDraft={() => setActiveTab('approvals')}
                />
              )}

              {activeTab === 'resume' && (
                <ResumeManager
                  candidate={activeCandidate}
                  onUpdateCandidate={handleUpdateCandidate}
                  onUploadResume={handleUploadResume}
                />
              )}

              {activeTab === 'approvals' && (
                <ApprovalCentre
                  applications={applications}
                  candidate={activeCandidate}
                  gmailStatus={gmailStatus}
                  onApprove={handleApproveDraft}
                  onReject={handleRejectDraft}
                  onSend={handleSendApprovedEmail}
                  onUpdateDraft={handleUpdateApplication}
                  onRegenerateDraft={handleRegenerateDraft}
                  onNavigateToGmail={() => setActiveTab('gmail')}
                />
              )}

              {activeTab === 'gmail' && (
                <GmailConnect
                  candidate={activeCandidate}
                  gmailStatus={gmailStatus}
                  onRefreshStatus={loadData}
                />
              )}

              {activeTab === 'applications' && (
                <Applications
                  applications={applications}
                  candidate={activeCandidate}
                  onUpdateApplication={handleUpdateApplication}
                  onNavigateToApproval={() => setActiveTab('approvals')}
                  onSyncResponses={async () => {
                    if (activeCandidate) {
                      await api.syncRecruiterResponses(activeCandidate.id);
                      await loadData();
                    }
                  }}
                />
              )}

              {activeTab === 'analytics' && (
                <Overview
                  candidate={activeCandidate}
                  summary={summary}
                  statusBreakdown={statusBreakdown}
                  domainBreakdown={domainBreakdown}
                  activities={activities}
                  onTriggerDiscovery={handleTriggerDiscovery}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'schedule' && (
                <ScheduleSettings
                  schedule={schedule}
                  onUpdateSchedule={async (data) => {
                    await api.updateSchedule(data);
                    await loadData();
                  }}
                  onTriggerManualRun={handleTriggerDiscovery}
                />
              )}

              {activeTab === 'friends' && (
                <FriendsContacts
                  candidates={candidates}
                  activeCandidate={activeCandidate}
                  onSelectCandidate={handleSelectCandidate}
                  onCreateCandidate={handleCreateCandidate}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
