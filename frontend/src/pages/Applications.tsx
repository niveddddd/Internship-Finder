import React, { useState } from 'react';
import { Application, Candidate } from '../types';
import {
  Briefcase,
  Search,
  Filter,
  ExternalLink,
  Edit2,
  Calendar,
  Clock,
  Building,
  CheckCircle,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';

interface ApplicationsProps {
  applications: Application[];
  candidate: Candidate;
  onUpdateApplication: (appId: number, data: Partial<Application>) => Promise<void>;
  onNavigateToApproval: () => void;
  onSyncResponses?: () => Promise<void>;
}

const ALL_STATUSES = [
  'All',
  'Shortlisted',
  'Draft Created',
  'Awaiting Approval',
  'Approved',
  'Applied',
  'Response Received',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

const STATUS_BADGES: Record<string, string> = {
  Discovered: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  Shortlisted: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'Draft Created': 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  'Awaiting Approval': 'bg-amber-500/15 text-amber-300 border-amber-500/30 animate-pulse',
  Approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Applied: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  'Email Delivered': 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  'Response Received': 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  'Interview Scheduled': 'bg-teal-500/15 text-teal-300 border-teal-500/30 font-bold',
  Selected: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold',
  Rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export const Applications: React.FC<ApplicationsProps> = ({
  applications,
  candidate,
  onUpdateApplication,
  onNavigateToApproval,
  onSyncResponses,
}) => {
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [editingApp, setEditingApp] = useState<Application | null>(null);

  const handleSyncClick = async () => {
    if (!onSyncResponses) return;
    setSyncing(true);
    setSyncMsg(null);
    try {
      await onSyncResponses();
      setSyncMsg('Recruiter replies checked.');
    } catch (e: any) {
      setSyncMsg(e.message || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };
  const [modalStatus, setModalStatus] = useState('');
  const [modalNotes, setModalNotes] = useState('');
  const [modalResponse, setModalResponse] = useState('');
  const [modalInterviewDate, setModalInterviewDate] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = applications.filter((app) => {
    const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
    const matchesSearch =
      !search ||
      app.internship?.company.toLowerCase().includes(search.toLowerCase()) ||
      app.internship?.title.toLowerCase().includes(search.toLowerCase()) ||
      (app.email_subject && app.email_subject.toLowerCase().includes(search.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const openEditModal = (app: Application) => {
    setEditingApp(app);
    setModalStatus(app.status);
    setModalNotes(app.notes || '');
    setModalResponse(app.recruiter_response || '');
    setModalInterviewDate(app.interview_date ? app.interview_date.substring(0, 10) : '');
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;

    setSaving(true);
    try {
      await onUpdateApplication(editingApp.id, {
        status: modalStatus,
        notes: modalNotes,
        recruiter_response: modalResponse,
        interview_date: modalInterviewDate ? new Date(modalInterviewDate).toISOString() : undefined,
      });
      setEditingApp(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Briefcase className="h-6 w-6 text-indigo-400" />
            Application Tracker & Pipeline
          </h1>
          <p className="text-sm text-slate-400">
            Track status, notes, responses, and scheduled interviews for {candidate.name}.
          </p>
        </div>

        {onSyncResponses && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {syncMsg && <span className="text-xs text-indigo-300">{syncMsg}</span>}
            <button
              onClick={handleSyncClick}
              disabled={syncing}
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/90 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer disabled:opacity-50"
            >
              <span>{syncing ? 'Scanning Gmail...' : 'Scan for Recruiter Replies'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Search and Status Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search company, internship role, or subject..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 pl-9 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? 'All Pipeline Stages' : st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Applications Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-slate-600 mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No applications match this filter</h3>
          <p className="mt-1 text-xs text-slate-500">
            Shortlist opportunities from the Discover or Recommended sections to track them here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Opportunity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Recipient</th>
                  <th className="py-3 px-4">Applied / Created</th>
                  <th className="py-3 px-4">Recruiter Response</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-850/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white text-sm">
                        {app.internship?.title || 'Internship'}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                        <span className="text-indigo-400 font-semibold">{app.internship?.company}</span>
                        <span>•</span>
                        <span>{app.internship?.location}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                          STATUS_BADGES[app.status] || 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {app.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-400">
                      {app.recipient_email || (
                        <span className="italic text-slate-500">Not specified yet</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-[11px] text-slate-400 whitespace-nowrap">
                      {app.sent_at
                        ? `Sent ${new Date(app.sent_at).toLocaleDateString()}`
                        : `Draft ${new Date(app.created_at).toLocaleDateString()}`}
                    </td>

                    <td className="py-3.5 px-4 max-w-xs truncate text-[11px] text-slate-400">
                      {app.recruiter_response || (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {app.status === 'Awaiting Approval' && (
                          <button
                            onClick={onNavigateToApproval}
                            className="rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                          >
                            Review Draft
                          </button>
                        )}
                        <button
                          onClick={() => openEditModal(app)}
                          className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          Update
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Update Application Modal */}
      {editingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">
                Update Application: {editingApp.internship?.company}
              </h3>
              <button
                onClick={() => setEditingApp(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold uppercase text-[10px] block mb-1">
                  Application Status
                </label>
                <select
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  {ALL_STATUSES.slice(1).map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase text-[10px] block mb-1">
                  Recruiter Response / Feedback
                </label>
                <textarea
                  rows={3}
                  placeholder="Paste response email, feedback, or test link..."
                  value={modalResponse}
                  onChange={(e) => setModalResponse(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase text-[10px] block mb-1">
                  Interview Date (If Scheduled)
                </label>
                <input
                  type="date"
                  value={modalInterviewDate}
                  onChange={(e) => setModalInterviewDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase text-[10px] block mb-1">
                  Private Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Interview questions, salary expectations, follow-up notes..."
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingApp(null)}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Updates'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
