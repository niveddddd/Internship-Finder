import React, { useState } from 'react';
import { DiscoveryScheduleData } from '../types';
import {
  CalendarClock,
  Play,
  Pause,
  RefreshCw,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Sparkles,
  Info,
} from 'lucide-react';

interface ScheduleSettingsProps {
  schedule: DiscoveryScheduleData | null;
  onUpdateSchedule: (data: Partial<DiscoveryScheduleData>) => Promise<void>;
  onTriggerManualRun: () => Promise<void>;
}

export const ScheduleSettings: React.FC<ScheduleSettingsProps> = ({
  schedule,
  onUpdateSchedule,
  onTriggerManualRun,
}) => {
  const [running, setRunning] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleToggleActive = async () => {
    if (!schedule) return;
    setStatusMsg(null);
    try {
      await onUpdateSchedule({ is_active: !schedule.is_active });
      setStatusMsg(
        schedule.is_active ? 'Scheduled discovery paused.' : 'Daily 9:00 AM discovery activated!'
      );
    } catch (err: any) {
      setStatusMsg(`Error: ${err.message}`);
    }
  };

  const handleManualRun = async () => {
    setRunning(true);
    setStatusMsg(null);
    try {
      await onTriggerManualRun();
      setStatusMsg('Discovery cycle completed successfully!');
    } catch (err: any) {
      setStatusMsg(`Discovery failed: ${err.message}`);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          <CalendarClock className="h-6 w-6 text-indigo-400" />
          Scheduled Discovery & Automation
        </h1>
        <p className="text-sm text-slate-400">
          Configure automated recurring internship scans and monitor daily discovery reports.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-xs font-semibold text-indigo-300 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Main Schedule Control Card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Daily 9:00 AM IST Discovery Run</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                  schedule?.is_active
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-700/50 text-slate-400 border-slate-600'
                }`}
              >
                {schedule?.is_active ? 'ACTIVE & RUNNING' : 'PAUSED'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Searches company portals, Jobicy feeds, and Indian tech boards daily at 09:00 IST without human intervention.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleToggleActive}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                schedule?.is_active
                  ? 'border border-amber-500/30 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20'
              }`}
            >
              {schedule?.is_active ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Pause Daily Schedule</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Activate Schedule</span>
                </>
              )}
            </button>

            <button
              onClick={handleManualRun}
              disabled={running}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />
              <span>{running ? 'Running Scan...' : 'Trigger Immediate Discovery'}</span>
            </button>
          </div>
        </div>

        {/* Schedule metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800 text-xs">
          <div className="rounded-xl bg-slate-950/40 border border-slate-800/80 p-3.5">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block">Cron Schedule</span>
            <span className="text-white font-mono font-bold mt-1 block">
              {schedule?.cron_expression || '0 9 * * *'} (9:00 AM IST)
            </span>
          </div>

          <div className="rounded-xl bg-slate-950/40 border border-slate-800/80 p-3.5">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block">Configured Sources</span>
            <span className="text-indigo-300 font-semibold mt-1 block truncate">
              {schedule?.sources || 'Official Portals, LinkedIn, Jobicy'}
            </span>
          </div>

          <div className="rounded-xl bg-slate-950/40 border border-slate-800/80 p-3.5">
            <span className="text-[10px] font-semibold text-slate-400 uppercase block">Last Run Summary</span>
            <span className="text-slate-300 text-[11px] mt-1 block truncate">
              {schedule?.last_run_at
                ? `${new Date(schedule.last_run_at).toLocaleString()}`
                : 'Not run yet'}
            </span>
          </div>
        </div>

        {/* Last Run Report Content */}
        {schedule?.last_run_summary && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-slate-400">Latest Execution Report</span>
            <p className="text-slate-300 font-mono text-[11px] leading-relaxed">
              {schedule.last_run_summary}
            </p>
          </div>
        )}
      </div>

      {/* Safety Guarantee */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex items-start gap-3 text-xs text-slate-400">
        <ShieldCheck className="h-5 w-5 text-emerald-400 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold text-slate-200">Scheduled Execution Safety Protocol</span>
          <p className="text-[11px] leading-relaxed">
            The automated scheduler discovers new listings, verifies active links, removes duplicates, and generates match scores against candidate profiles. It will <strong>never</strong> automatically send emails or submit applications without your review.
          </p>
        </div>
      </div>
    </div>
  );
};
