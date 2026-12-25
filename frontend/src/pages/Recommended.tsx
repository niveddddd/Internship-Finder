import React, { useState } from 'react';
import { InternshipMatch, Candidate } from '../types';
import {
  Star,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  MapPin,
  Banknote,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Filter,
} from 'lucide-react';

interface RecommendedProps {
  matches: InternshipMatch[];
  candidate: Candidate;
  onShortlist: (internshipId: number) => Promise<void>;
  onNavigateToDraft: () => void;
}

export const Recommended: React.FC<RecommendedProps> = ({
  matches,
  candidate,
  onShortlist,
  onNavigateToDraft,
}) => {
  const [minScoreFilter, setMinScoreFilter] = useState(50);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const filteredMatches = matches.filter((m) => m.match_score >= minScoreFilter);

  const getScoreBadge = (score: number) => {
    if (score >= 80)
      return {
        bg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        label: 'Strong Match',
        bar: 'bg-emerald-500',
      };
    if (score >= 65)
      return {
        bg: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
        label: 'Good Match',
        bar: 'bg-indigo-500',
      };
    if (score >= 50)
      return {
        bg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        label: 'Consider',
        bar: 'bg-amber-500',
      };
    return {
      bg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      label: 'Skill Gap',
      bar: 'bg-rose-500',
    };
  };

  const handleApplyClick = async (internshipId: number) => {
    setProcessingId(internshipId);
    try {
      await onShortlist(internshipId);
      onNavigateToDraft();
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-indigo-400" />
            AI Resume Matching Engine
          </h1>
          <p className="text-sm text-slate-400">
            Transparent match scores calculated against {candidate.name}'s verified BCA resume & skills.
          </p>
        </div>

        {/* Score Threshold Filter */}
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 self-start">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs text-slate-300 font-medium">Min Match Score:</span>
          <select
            value={minScoreFilter}
            onChange={(e) => setMinScoreFilter(Number(e.target.value))}
            className="bg-transparent text-xs font-bold text-indigo-400 focus:outline-none cursor-pointer"
          >
            <option value={0} className="bg-slate-900 text-white">All Scores (0%+)</option>
            <option value={50} className="bg-slate-900 text-white">50%+ (Consider & Above)</option>
            <option value={70} className="bg-slate-900 text-white">70%+ (High Match)</option>
            <option value={85} className="bg-slate-900 text-white">85%+ (Top Recommendations)</option>
          </select>
        </div>
      </div>

      {/* Matches List */}
      {filteredMatches.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center">
          <Star className="mx-auto h-10 w-10 text-slate-600 mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No opportunities meet this score threshold</h3>
          <p className="mt-1 text-xs text-slate-500">
            Try lowering the score filter or uploading an updated resume with more skills in the Resume Manager.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((m) => {
            const badge = getScoreBadge(m.match_score);
            const item = m.internship;
            if (!item) return null;

            return (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition-all hover:border-slate-700 hover:shadow-xl"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-lg font-bold text-white">{item.title}</h3>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${badge.bg}`}>
                        {m.recommendation}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-400">
                      <span className="font-semibold text-indigo-300 text-sm">{item.company}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-indigo-400" />
                        {item.location} ({item.work_mode})
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                        <Banknote className="h-3.5 w-3.5" />
                        {item.stipend || 'Competitive'}
                      </span>
                    </div>
                  </div>

                  {/* Score Indicator & Action */}
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-2xl font-black text-white">{m.match_score}%</div>
                      <div className="text-[10px] text-slate-400 uppercase font-semibold">Suitability Score</div>
                    </div>
                    <div className="w-24 h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full ${badge.bar}`} style={{ width: `${m.match_score}%` }} />
                    </div>
                    <button
                      onClick={() => handleApplyClick(item.id)}
                      disabled={processingId === item.id}
                      className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/25 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span>{processingId === item.id ? 'Drafting...' : 'Draft Application'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Match Transparency Breakdown */}
                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  {/* Why you match */}
                  <div className="rounded-xl bg-emerald-950/20 border border-emerald-900/30 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Why You Match</span>
                    </div>
                    <ul className="space-y-1 text-emerald-200/80 text-[11px]">
                      {m.match_reasons.map((reason, rIdx) => (
                        <li key={rIdx}>• {reason}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Missing Skills */}
                  <div className="rounded-xl bg-amber-950/20 border border-amber-900/30 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-amber-400">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Missing / Desired Skills</span>
                    </div>
                    {m.missing_skills.length === 0 ? (
                      <p className="text-amber-200/70 text-[11px]">No skill gaps detected for this role!</p>
                    ) : (
                      <ul className="space-y-1 text-amber-200/80 text-[11px]">
                        {m.missing_skills.map((skill, sIdx) => (
                          <li key={sIdx}>• {skill}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Recommendations */}
                  <div className="rounded-xl bg-indigo-950/20 border border-indigo-900/30 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-indigo-400">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>Recommended Next Steps</span>
                    </div>
                    <ul className="space-y-1 text-indigo-200/80 text-[11px]">
                      {m.recommended_improvements.length > 0 ? (
                        m.recommended_improvements.map((imp, iIdx) => <li key={iIdx}>• {imp}</li>)
                      ) : (
                        <li>• Ready to apply. Generate your personalized email draft.</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
