import React, { useState } from 'react';
import { Candidate } from '../types';
import {
  Users,
  UserPlus,
  ShieldCheck,
  CheckCircle,
  GraduationCap,
  Mail,
  Phone,
  MapPin,
  Sparkles,
  ArrowRight,
  User,
} from 'lucide-react';

interface FriendsContactsProps {
  candidates: Candidate[];
  activeCandidate: Candidate | null;
  onSelectCandidate: (candidate: Candidate) => void;
  onCreateCandidate: (data: Partial<Candidate>) => Promise<void>;
}

export const FriendsContacts: React.FC<FriendsContactsProps> = ({
  candidates,
  activeCandidate,
  onSelectCandidate,
  onCreateCandidate,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [education, setEducation] = useState('Bachelor of Computer Applications (BCA)');
  const [university, setUniversity] = useState('Example University');
  const [graduationYear, setGraduationYear] = useState(2027);
  const [status, setStatus] = useState('Final-year student');
  const [location, setLocation] = useState('Remote');
  const [relationship, setRelationship] = useState('Friend');
  const [skillsString, setSkillsString] = useState('Python, Web Development, SQL');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const skillsArray = skillsString
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await onCreateCandidate({
        name,
        email,
        phone,
        education,
        university,
        graduation_year: graduationYear,
        status,
        location,
        relationship,
        skills: skillsArray,
        preferred_domains: ['Software Development', 'Web Development', 'Python Development'],
        preferred_locations: ['Bangalore', 'Kochi', 'Remote'],
        is_primary: false,
      });

      setShowAddModal(false);
      // Reset form
      setName('');
      setEmail('');
      setPhone('');
      setSkillsString('Python, Web Development, SQL');
    } catch (err: any) {
      setErrorMsg(err.message);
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
            <Users className="h-6 w-6 text-indigo-400" />
            Friends & Candidate Profiles
          </h1>
          <p className="text-sm text-slate-400">
            Manage separate candidate profiles for your friends and girlfriend with strict data and approval isolation.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:from-indigo-500 hover:to-indigo-600 active:scale-95 transition-all cursor-pointer self-start"
        >
          <UserPlus className="h-4 w-4" />
          <span>Add New Candidate Profile</span>
        </button>
      </div>

      {/* Privacy Guarantee Card */}
      <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-5 text-indigo-200 space-y-1 text-xs">
        <div className="flex items-center gap-2 font-bold text-indigo-300">
          <ShieldCheck className="h-5 w-5 text-indigo-400" />
          <span>Multi-Person Privacy & Isolation Guarantees</span>
        </div>
        <p className="text-indigo-200/80 leading-relaxed text-[11px]">
          Every candidate profile is completely isolated: separate resume files, independent skill match scoring, distinct Gmail OAuth connections, and separate application tracking. An email for one candidate will never be sent via another candidate's account.
        </p>
      </div>

      {/* Candidates List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {candidates.map((cand) => {
          const isSelected = activeCandidate?.id === cand.id;
          return (
            <div
              key={cand.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                isSelected
                  ? 'border-indigo-500 bg-slate-900/90 shadow-xl shadow-indigo-500/10 ring-1 ring-indigo-500/50'
                  : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                        cand.is_primary
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {cand.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{cand.name}</h3>
                      <span className="text-[11px] text-indigo-400 font-semibold">
                        {cand.is_primary ? 'Primary (You)' : cand.relationship}
                      </span>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5">
                      ACTIVE
                    </span>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-400">
                  <div className="flex items-center gap-1.5 truncate">
                    <GraduationCap className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
                    <span className="truncate">{cand.education || 'BCA'} ({cand.graduation_year || 2027})</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Mail className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
                    <span className="truncate">{cand.email}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <MapPin className="h-3.5 w-3.5 text-slate-500 flex-shrink-0" />
                    <span className="truncate">{cand.location || 'India'}</span>
                  </div>
                </div>

                {/* Skills tags preview */}
                <div className="mt-4 flex flex-wrap gap-1">
                  {cand.skills?.slice(0, 4).map((s, idx) => (
                    <span
                      key={idx}
                      className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300"
                    >
                      {s}
                    </span>
                  ))}
                  {(cand.skills?.length || 0) > 4 && (
                    <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-400">
                      +{cand.skills.length - 4} more
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                <span className="text-[10px] text-slate-500">
                  {cand.resume_filename ? 'Master Resume Uploaded' : 'No Resume Attached'}
                </span>

                {!isSelected ? (
                  <button
                    onClick={() => onSelectCandidate(cand)}
                    className="flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer"
                  >
                    <span>Switch to Profile</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-slate-400">Currently Selected</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Candidate Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-indigo-400" />
                Add Candidate Profile
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-semibold text-rose-300">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Emily Sebastian"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Relationship</label>
                  <select
                    value={relationship}
                    onChange={(e) => setRelationship(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                  >
                    <option value="Friend">Friend</option>
                    <option value="Girlfriend">Girlfriend</option>
                    <option value="Classmate">Classmate</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Email Address *</label>
                  <input
                    type="email"
                    placeholder="candidate@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="e.g. your contact number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Degree / Education</label>
                  <input
                    type="text"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-slate-400 font-semibold block mb-1">Graduation Year</label>
                  <input
                    type="number"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 font-semibold block mb-1">
                  Skills (Comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="Python, React, Web Development, SQL"
                  value={skillsString}
                  onChange={(e) => setSkillsString(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-600/20 active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Creating...' : 'Create Candidate Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
