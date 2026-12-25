import React, { useState } from 'react';
import { Candidate, AnalyticsSummary, AuditActivity } from '../types';
import {
  Compass,
  Star,
  Bookmark,
  MailCheck,
  Send,
  MessageSquare,
  Calendar,
  Sparkles,
  RefreshCw,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

interface OverviewProps {
  candidate: Candidate;
  summary: AnalyticsSummary;
  statusBreakdown: { status: string; count: number }[];
  domainBreakdown: { domain: string; count: number }[];
  activities: AuditActivity[];
  onTriggerDiscovery: () => Promise<void>;
  onNavigate: (tab: string) => void;
}

const STATUS_COLORS: Record<string, string> = {
  Discovered: '#64748b',
  Shortlisted: '#38bdf8',
  'Draft Created': '#a855f7',
  'Awaiting Approval': '#f59e0b',
  Approved: '#10b981',
  Applied: '#6366f1',
  'Email Delivered': '#3b82f6',
  'Response Received': '#ec4899',
  'Interview Scheduled': '#14b8a6',
  Selected: '#22c55e',
  Rejected: '#ef4444',
};

export const Overview: React.FC<OverviewProps> = ({
  candidate,
  summary,
  statusBreakdown,
  domainBreakdown,
  activities,
  onTriggerDiscovery,
  onNavigate,
}) => {
  const [syncing, setSyncing] = useState(false);

  const handleDiscoveryClick = async () => {
    setSyncing(true);
    try {
      await onTriggerDiscovery();
    } finally {
      setSyncing(false);
    }
  };

  const cards = [
    {
      title: 'Discovered Internships',
      count: summary.new_internships,
      icon: Compass,
      color: 'from-blue-600/20 to-blue-500/10 text-blue-400 border-blue-500/20',
      action: () => onNavigate('discover'),
    },
    {
      title: 'Recommended for You',
      count: summary.recommended,
      icon: Star,
      color: 'from-indigo-600/20 to-indigo-500/10 text-indigo-400 border-indigo-500/20',
      action: () => onNavigate('recommended'),
    },
    {
      title: 'Shortlisted',
      count: summary.shortlisted,
      icon: Bookmark,
      color: 'from-cyan-600/20 to-cyan-500/10 text-cyan-400 border-cyan-500/20',
      action: () => onNavigate('applications'),
    },
    {
      title: 'Awaiting Approval',
      count: summary.awaiting_approval,
      icon: MailCheck,
      color: 'from-amber-600/20 to-amber-500/10 text-amber-400 border-amber-500/30',
      action: () => onNavigate('approvals'),
      highlight: summary.awaiting_approval > 0,
    },
    {
      title: 'Applications Sent',
      count: summary.applied,
      icon: Send,
      color: 'from-emerald-600/20 to-emerald-500/10 text-emerald-400 border-emerald-500/20',
      action: () => onNavigate('applications'),
    },
    {
      title: 'Responses Received',
      count: summary.responses_received,
      icon: MessageSquare,
      color: 'from-pink-600/20 to-pink-500/10 text-pink-400 border-pink-500/20',
      action: () => onNavigate('applications'),
    },
    {
      title: 'Interviews Scheduled',
      count: summary.interviews_scheduled,
      icon: Calendar,
      color: 'from-teal-600/20 to-teal-500/10 text-teal-400 border-teal-500/20',
      action: () => onNavigate('applications'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 p-6 md:p-8">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-500/20 px-3 py-0.5 text-xs font-semibold text-indigo-300 border border-indigo-500/30">
                {candidate.education || 'BCA'} Candidate
              </span>
              <span className="text-xs text-slate-400">
                {candidate.university || 'Example University'} (Class of {candidate.graduation_year || 2027})
              </span>
            </div>
            <h1 className="mt-2 text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, {candidate.name}
            </h1>
            <p className="mt-1 text-sm text-slate-300 max-w-2xl">
              YC AI is actively scanning verified tech opportunities across Bangalore, Kochi, and Remote India matching your profile.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleDiscoveryClick}
              disabled={syncing}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:from-indigo-500 hover:to-indigo-600 active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Scanning Sources...' : 'Discover Opportunities Now'}</span>
            </button>
            <button
              onClick={() => onNavigate('recommended')}
              className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
            >
              <Star className="h-4 w-4 text-amber-400" />
              <span>View Match Scores</span>
            </button>
          </div>
        </div>
      </div>

      {/* Safety Notice if Awaiting Approvals */}
      {summary.awaiting_approval > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-200">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-400 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold">
                You have {summary.awaiting_approval} application email draft{summary.awaiting_approval > 1 ? 's' : ''} awaiting review
              </p>
              <p className="text-xs text-amber-300/80">
                Remember: No email can be sent without your explicit line-by-line approval.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('approvals')}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
          >
            Review & Approve <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 7 Core Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              onClick={card.action}
              className={`group relative overflow-hidden rounded-xl border bg-slate-900/60 p-4 transition-all hover:bg-slate-850 hover:border-slate-600 hover:shadow-lg cursor-pointer ${
                card.color
              } ${card.highlight ? 'ring-2 ring-amber-500/40 animate-pulse' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{card.title}</span>
                <Icon className="h-4 w-4 transition-transform group-hover:scale-125" />
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight text-white">
                {card.count}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts & Analytics Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Breakdown Bar Chart */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
            Application Pipeline Status
          </h3>
          {statusBreakdown.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-500">
              No applications recorded yet. Shortlist an internship to begin tracking.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusBreakdown} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <XAxis
                    dataKey="status"
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    interval={0}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {statusBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={STATUS_COLORS[entry.status] || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Domain Distribution */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
            Active Internship Domain Distribution
          </h3>
          {domainBreakdown.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-500">
              No internships discovered yet.
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto max-h-56 pr-2">
              {domainBreakdown.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium truncate max-w-[240px]">
                    {item.domain}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-28 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded-full"
                        style={{
                          width: `${Math.min(100, (item.count / summary.new_internships) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="text-slate-400 font-semibold w-6 text-right">
                      {item.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity Audit Logs */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
          Audit Log & Platform Activity
        </h3>
        {activities.length === 0 ? (
          <p className="text-xs text-slate-500">No activity logged yet.</p>
        ) : (
          <div className="space-y-2">
            {activities.map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between rounded-lg border border-slate-800/80 bg-slate-950/40 p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-400 border border-indigo-500/20">
                      {act.action}
                    </span>
                    {act.target && (
                      <span className="font-semibold text-slate-200">{act.target}</span>
                    )}
                  </div>
                  {act.details && (
                    <p className="mt-1 text-slate-400 text-[11px]">{act.details}</p>
                  )}
                </div>
                <span className="text-[10px] text-slate-500 font-mono whitespace-nowrap ml-4">
                  {act.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
