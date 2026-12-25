import React, { useState } from 'react';
import { Internship, Candidate } from '../types';
import {
  Search,
  Filter,
  MapPin,
  Clock,
  Banknote,
  GraduationCap,
  ExternalLink,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Sparkles,
} from 'lucide-react';

interface DiscoverProps {
  internships: Internship[];
  candidate: Candidate;
  onShortlist: (internshipId: number) => Promise<void>;
  onNavigateToDraft: () => void;
}

export const Discover: React.FC<DiscoverProps> = ({
  internships,
  candidate,
  onShortlist,
  onNavigateToDraft,
}) => {
  const [search, setSearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');
  const [selectedMode, setSelectedMode] = useState('All');
  const [selectedStipend, setSelectedStipend] = useState('All');
  const [shortlistingId, setShortlistingId] = useState<number | null>(null);

  const domains = [
    'All',
    'Software Development',
    'Python Development',
    'Web Development',
    'Cloud Computing',
    'Cloud Security',
    'Cybersecurity',
    'Artificial Intelligence and Machine Learning',
  ];

  const filtered = internships.filter((item) => {
    const matchesSearch =
      !search ||
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.company.toLowerCase().includes(search.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(search.toLowerCase()));

    const matchesDomain =
      selectedDomain === 'All' || item.domain.toLowerCase() === selectedDomain.toLowerCase();

    const matchesMode =
      selectedMode === 'All' || item.work_mode.toLowerCase() === selectedMode.toLowerCase();

    const matchesStipend =
      selectedStipend === 'All' || item.stipend_type.toLowerCase() === selectedStipend.toLowerCase();

    return matchesSearch && matchesDomain && matchesMode && matchesStipend;
  });

  const handleShortlistClick = async (id: number) => {
    setShortlistingId(id);
    try {
      await onShortlist(id);
      onNavigateToDraft();
    } finally {
      setShortlistingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Discover Verified Internships
          </h1>
          <p className="text-sm text-slate-400">
            Real, active opportunities from official career portals & verified feeds for {candidate.name}.
          </p>
        </div>
        <div className="text-xs font-semibold text-slate-400 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 self-start">
          Showing <span className="text-indigo-400">{filtered.length}</span> of {internships.length} opportunities
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        {/* Search Input */}
        <div className="relative md:col-span-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, company, or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 pl-9 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Domain Filter */}
        <div>
          <select
            value={selectedDomain}
            onChange={(e) => setSelectedDomain(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Domains</option>
            {domains.slice(1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* Work Mode Filter */}
        <div>
          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Work Modes</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="On-site">On-site</option>
          </select>
        </div>

        {/* Stipend Filter */}
        <div>
          <select
            value={selectedStipend}
            onChange={(e) => setSelectedStipend(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
          >
            <option value="All">All Stipend Types</option>
            <option value="Paid">Paid Only (Prioritized)</option>
            <option value="Unpaid">Unpaid / Experience</option>
          </select>
        </div>
      </div>

      {/* Internships Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-600 mb-3" />
          <h3 className="text-base font-semibold text-slate-300">No matching internships found</h3>
          <p className="mt-1 text-xs text-slate-500">
            Try adjusting your search query, location filter, or domain selection.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition-all hover:border-slate-700 hover:shadow-xl hover:shadow-indigo-500/5"
            >
              <div>
                {/* Header: Title, Company & Badges */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-indigo-400">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-semibold text-indigo-300 text-sm">{item.company}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-xs text-slate-400">{item.source_platform}</span>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${
                      item.stipend_type.toLowerCase() === 'paid'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {item.stipend_type.toUpperCase()}
                  </span>
                </div>

                {/* Key attributes: Location, Mode, Duration, Stipend */}
                <div className="mt-3.5 flex flex-wrap gap-2 text-xs">
                  <div className="flex items-center gap-1 text-slate-300 bg-slate-800/60 rounded-lg px-2.5 py-1">
                    <MapPin className="h-3.5 w-3.5 text-indigo-400" />
                    <span>{item.location}</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-300 bg-slate-800/60 rounded-lg px-2.5 py-1">
                    <Clock className="h-3.5 w-3.5 text-cyan-400" />
                    <span>{item.duration || '3-6 Months'}</span>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-400 bg-emerald-500/10 rounded-lg px-2.5 py-1 font-semibold">
                    <Banknote className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{item.stipend || 'Competitive'}</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-300 bg-slate-800/60 rounded-lg px-2.5 py-1">
                    <GraduationCap className="h-3.5 w-3.5 text-amber-400" />
                    <span className="truncate max-w-[180px]">{item.eligibility || 'BCA / Students'}</span>
                  </div>
                </div>

                {/* Description */}
                {item.description && (
                  <p className="mt-3 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                )}

                {/* Skills tags */}
                {item.required_skills && item.required_skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.required_skills.map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="rounded-md bg-slate-800/90 px-2 py-0.5 text-[10px] font-medium text-slate-300 border border-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Card Footer: Status & Actions */}
              <div className="mt-5 pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{item.verification_status}</span>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={item.official_apply_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition-colors"
                  >
                    <span>Careers Page</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>

                  <button
                    onClick={() => handleShortlistClick(item.id)}
                    disabled={shortlistingId === item.id}
                    className="flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 active:scale-95 transition-all cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>
                      {shortlistingId === item.id ? 'Drafting...' : 'Shortlist & Draft Email'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
