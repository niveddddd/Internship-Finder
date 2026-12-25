import React from 'react';
import { Candidate, GmailStatus } from '../types';
import { Sparkles, ShieldCheck, Mail, User, Users } from 'lucide-react';

interface NavbarProps {
  candidates: Candidate[];
  activeCandidate: Candidate | null;
  onSelectCandidate: (candidate: Candidate) => void;
  gmailStatus: GmailStatus | null;
  pendingApprovalsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  candidates,
  activeCandidate,
  onSelectCandidate,
  gmailStatus,
  pendingApprovalsCount,
}) => {
  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-800 bg-slate-900/90 px-6 backdrop-blur-md">
      {/* Brand Logo & Name */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-amber-400 text-white shadow-lg shadow-indigo-500/20">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight text-white">YC AI</span>
            <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-xs font-semibold text-indigo-400 border border-indigo-500/20">
              v1.0 Production
            </span>
          </div>
          <p className="text-xs text-slate-400 hidden sm:block">
            Intelligent Internship Finder & Multi-Person Application Platform
          </p>
        </div>
      </div>

      {/* Candidate Selector & Status Indicators */}
      <div className="flex items-center gap-4">
        {/* Gmail Connection Status Pill */}
        <div
          className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium border ${
            gmailStatus?.is_connected
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
          }`}
          title={
            gmailStatus?.is_connected
              ? `Connected to Gmail: ${gmailStatus.email_address}`
              : 'Gmail not connected. Configure OAuth in Gmail tab.'
          }
        >
          <Mail className="h-3.5 w-3.5" />
          <span className="hidden md:inline">
            {gmailStatus?.is_connected ? 'Gmail Connected' : 'Gmail Disconnected'}
          </span>
          <span
            className={`h-2 w-2 rounded-full ${
              gmailStatus?.is_connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
            }`}
          />
        </div>

        {/* Pending Approvals Badge */}
        {pendingApprovalsCount > 0 && (
          <div className="flex items-center gap-1.5 rounded-full bg-rose-500/15 border border-rose-500/30 px-3 py-1 text-xs font-semibold text-rose-300 animate-bounce">
            <ShieldCheck className="h-3.5 w-3.5 text-rose-400" />
            <span>{pendingApprovalsCount} Approval{pendingApprovalsCount > 1 ? 's' : ''} Needed</span>
          </div>
        )}

        {/* Active Candidate Profile Selector */}
        <div className="flex items-center gap-2 rounded-xl bg-slate-800/80 border border-slate-700/80 px-3 py-1.5 text-sm">
          <User className="h-4 w-4 text-indigo-400" />
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider">
              Active Candidate
            </span>
            <select
              className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              value={activeCandidate?.id || ''}
              onChange={(e) => {
                const found = candidates.find((c) => c.id === Number(e.target.value));
                if (found) onSelectCandidate(found);
              }}
            >
              {candidates.map((cand) => (
                <option key={cand.id} value={cand.id} className="bg-slate-900 text-white">
                  {cand.name} {cand.is_primary ? '(You - Primary)' : `(${cand.relationship})`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
};
