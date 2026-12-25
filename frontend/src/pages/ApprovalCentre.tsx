import React, { useState } from 'react';
import { Application, Candidate, GmailStatus } from '../types';
import {
  ShieldAlert,
  CheckCircle,
  XCircle,
  Send,
  Edit3,
  FileText,
  Mail,
  Building,
  User,
  Paperclip,
  Save,
  AlertTriangle,
  Clock,
  Sparkles,
} from 'lucide-react';

interface ApprovalCentreProps {
  applications: Application[];
  candidate: Candidate;
  gmailStatus: GmailStatus | null;
  onApprove: (appId: number) => Promise<void>;
  onReject: (appId: number, reason?: string) => Promise<void>;
  onSend: (appId: number) => Promise<void>;
  onUpdateDraft: (appId: number, data: Partial<Application>) => Promise<void>;
  onRegenerateDraft: (appId: number) => Promise<void>;
  onNavigateToGmail: () => void;
}

export const ApprovalCentre: React.FC<ApprovalCentreProps> = ({
  applications,
  candidate,
  gmailStatus,
  onApprove,
  onReject,
  onSend,
  onUpdateDraft,
  onRegenerateDraft,
  onNavigateToGmail,
}) => {
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [editing, setEditing] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const pendingApps = applications.filter(
    (a) =>
      a.status === 'Awaiting Approval' ||
      a.status === 'Draft Created' ||
      (a.status === 'Approved' && !a.sent_at)
  );

  const openAppModal = (app: Application) => {
    setSelectedApp(app);
    setRecipientEmail(app.recipient_email || '');
    setEmailSubject(app.email_subject || '');
    setEmailBody(app.email_body || '');
    setEditing(false);
    setStatusMsg(null);
  };

  const handleSaveDraft = async () => {
    if (!selectedApp) return;
    setProcessing(true);
    setStatusMsg(null);
    try {
      await onUpdateDraft(selectedApp.id, {
        recipient_email: recipientEmail,
        email_subject: emailSubject,
        email_body: emailBody,
      });
      setEditing(false);
      setStatusMsg({ type: 'success', text: 'Draft changes saved successfully.' });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setProcessing(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedApp) return;
    if (!recipientEmail || !recipientEmail.includes('@')) {
      setStatusMsg({
        type: 'error',
        text: 'A valid recipient email address is required before explicit approval.',
      });
      return;
    }

    setProcessing(true);
    setStatusMsg(null);
    try {
      // First save any unsaved edits
      await onUpdateDraft(selectedApp.id, {
        recipient_email: recipientEmail,
        email_subject: emailSubject,
        email_body: emailBody,
      });
      // Then approve
      await onApprove(selectedApp.id);
      setStatusMsg({
        type: 'success',
        text: 'Email draft explicitly approved! You may now dispatch it via Gmail.',
      });
      // Update local state
      setSelectedApp({
        ...selectedApp,
        approved_by_user: true,
        status: 'Approved',
        recipient_email: recipientEmail,
        email_subject: emailSubject,
        email_body: emailBody,
      });
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setProcessing(false);
    }
  };

  const handleSend = async () => {
    if (!selectedApp) return;
    if (!gmailStatus?.is_connected) {
      setStatusMsg({
        type: 'error',
        text: 'Gmail is not connected. Please connect your Gmail via the Gmail Connection tab.',
      });
      return;
    }

    setProcessing(true);
    setStatusMsg(null);
    try {
      await onSend(selectedApp.id);
      setStatusMsg({
        type: 'success',
        text: `Email successfully dispatched to ${recipientEmail} via Gmail!`,
      });
      setTimeout(() => setSelectedApp(null), 1800);
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedApp) return;
    setProcessing(true);
    setStatusMsg(null);
    try {
      await onReject(selectedApp.id);
      setSelectedApp(null);
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Strict Policy Banner */}
      <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-5 md:p-6 text-rose-200">
        <div className="flex items-start gap-4">
          <ShieldAlert className="h-7 w-7 text-rose-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white tracking-tight">
              Absolute Email Approval Protocol
            </h2>
            <p className="text-xs text-rose-200/80 leading-relaxed">
              No internship application email may ever be sent without your explicit, manual approval for that exact email, recipient, and message. YC AI enforces zero automated dispatching.
            </p>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Email Approval Centre</h1>
          <p className="text-sm text-slate-400">
            {pendingApps.length} application draft{pendingApps.length === 1 ? '' : 's'} waiting for candidate review
          </p>
        </div>
      </div>

      {/* Drafts List */}
      {pendingApps.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center">
          <CheckCircle className="mx-auto h-10 w-10 text-emerald-500 mb-3" />
          <h3 className="text-base font-semibold text-slate-300">All caught up!</h3>
          <p className="mt-1 text-xs text-slate-500">
            No application emails are currently awaiting approval. Shortlist new opportunities in Discover or Recommended to generate tailored drafts.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pendingApps.map((app) => {
            const internship = app.internship;
            return (
              <div
                key={app.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition-all hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                        app.approved_by_user
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30 animate-pulse'
                      }`}
                    >
                      {app.approved_by_user ? 'EXPLICITLY APPROVED' : 'AWAITING APPROVAL'}
                    </span>
                    <span className="text-xs text-slate-500">
                      Created {new Date(app.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-base font-bold text-white">
                    {internship?.title || 'Internship Opportunity'}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                    <span className="font-semibold text-indigo-300">{internship?.company}</span>
                    <span>•</span>
                    <span>Subject: {app.email_subject}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start md:self-center">
                  <button
                    onClick={() => openAppModal(app)}
                    className="flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Inspect & Review</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review & Explicit Approval Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-3xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="rounded-full bg-indigo-500/20 px-3 py-0.5 text-xs font-bold text-indigo-300 border border-indigo-500/30">
                  Explicit Review & Approval Gate
                </span>
                <h2 className="mt-2 text-xl font-bold text-white">
                  {selectedApp.internship?.title}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Company: <span className="text-white font-semibold">{selectedApp.internship?.company}</span> | Candidate:{' '}
                  <span className="text-indigo-400 font-semibold">{candidate.name}</span>
                </p>
              </div>

              <button
                onClick={() => setSelectedApp(null)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            {/* Notification message */}
            {statusMsg && (
              <div
                className={`rounded-xl p-3 text-xs font-semibold flex items-center gap-2 border ${
                  statusMsg.type === 'success'
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                }`}
              >
                {statusMsg.type === 'success' ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                <span>{statusMsg.text}</span>
              </div>
            )}

            {/* Verification details table */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px] uppercase">
                    Sender Account
                  </span>
                  <span className="text-white font-medium">{candidate.email}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px] uppercase">
                    Attachment Document
                  </span>
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <Paperclip className="h-3 w-3" />
                    {selectedApp.resume_attachment_name || `${candidate.name.replace(' ', '_')}_Resume.pdf`}
                  </span>
                </div>
              </div>

              {/* Recipient Email Input */}
              <div>
                <label className="text-slate-300 font-semibold block text-[11px] mb-1">
                  Recipient Email (Hiring Team / Recruiter Address) *
                </label>
                <input
                  type="email"
                  placeholder="e.g. careers@example.invalid or recruiter@example.invalid"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  required
                />
                {!recipientEmail && (
                  <p className="mt-1 text-[10px] text-amber-400">
                    * Enter a confirmed company hiring address before approving.
                  </p>
                )}
              </div>

              {/* Subject Input */}
              <div>
                <label className="text-slate-300 font-semibold block text-[11px] mb-1">
                  Email Subject Line
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Body Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold block text-[11px]">
                    Complete Email Message Body
                  </label>
                  <span className="text-[10px] text-slate-500">Edit text freely as needed</span>
                </div>
                <textarea
                  rows={10}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full font-sans rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs text-slate-200 leading-relaxed focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={processing}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Draft Edits</span>
                </button>

                <button
                  type="button"
                  onClick={handleReject}
                  disabled={processing}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-900/40 bg-rose-950/30 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-900/40 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject Draft</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {!selectedApp.approved_by_user ? (
                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={processing || !recipientEmail}
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-600/25 hover:from-emerald-500 hover:to-teal-500 active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle className="h-4 w-4" />
                    <span>Approve Exactly As Previewed</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={processing || !gmailStatus?.is_connected}
                    className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-6 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:from-indigo-500 hover:to-indigo-600 active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    <span>Send Approved Email Via Gmail</span>
                  </button>
                )}
              </div>
            </div>

            {selectedApp.approved_by_user && !gmailStatus?.is_connected && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 flex items-center justify-between text-xs text-amber-300">
                <span>Gmail account not connected yet. Connect Gmail to dispatch.</span>
                <button
                  onClick={onNavigateToGmail}
                  className="font-bold underline cursor-pointer ml-2"
                >
                  Go to Gmail Connect
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
