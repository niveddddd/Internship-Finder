import React, { useState } from 'react';
import { Candidate } from '../types';
import {
  FileText,
  Upload,
  CheckCircle,
  Plus,
  X,
  Save,
  GraduationCap,
  Briefcase,
  Phone,
  Mail,
  MapPin,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

interface ResumeManagerProps {
  candidate: Candidate;
  onUpdateCandidate: (data: Partial<Candidate>) => Promise<void>;
  onUploadResume: (file: File) => Promise<any>;
}

export const ResumeManager: React.FC<ResumeManagerProps> = ({
  candidate,
  onUpdateCandidate,
  onUploadResume,
}) => {
  const [formData, setFormData] = useState({
    name: candidate.name,
    education: candidate.education || '',
    university: candidate.university || '',
    graduation_year: candidate.graduation_year || 2027,
    status: candidate.status || 'Final-year student',
    location: candidate.location || '',
    phone: candidate.phone || '',
    email: candidate.email || '',
    linkedin_url: candidate.linkedin_url || '',
    github_url: candidate.github_url || '',
  });

  const [skills, setSkills] = useState<string[]>(candidate.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    try {
      await onUpdateCandidate({
        ...formData,
        skills,
      });
      setStatusMessage('Profile updated successfully!');
    } catch (err: any) {
      setStatusMessage(`Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setStatusMessage(null);
    try {
      const res = await onUploadResume(file);
      setStatusMessage(`Uploaded & parsed ${file.name}. Found ${res.detected_skills?.length || 0} skills.`);
      if (res.detected_skills) {
        const combined = Array.from(new Set([...skills, ...res.detected_skills]));
        setSkills(combined);
      }
    } catch (err: any) {
      setStatusMessage(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <FileText className="h-6 w-6 text-indigo-400" />
            Candidate Profile & Resume Manager
          </h1>
          <p className="text-sm text-slate-400">
            Manage your verified academic records, master resume files, and technical competencies.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-xs font-semibold text-indigo-300">
          <CheckCircle className="h-4 w-4 text-indigo-400 flex-shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Profile Editor Form */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-400" />
            Verified Profile Details
          </h2>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Full Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Degree / Program
                </label>
                <input
                  type="text"
                  value={formData.education}
                  onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  University / Institute
                </label>
                <input
                  type="text"
                  value={formData.university}
                  onChange={(e) => setFormData({ ...formData, university: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Graduation Year & Status
                </label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <input
                    type="number"
                    value={formData.graduation_year}
                    onChange={(e) =>
                      setFormData({ ...formData, graduation_year: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Location
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Email Address
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  LinkedIn URL
                </label>
                <input
                  type="url"
                  value={formData.linkedin_url}
                  onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  GitHub Profile URL
                </label>
                <input
                  type="url"
                  value={formData.github_url}
                  onChange={(e) => setFormData({ ...formData, github_url: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Technical Skills Management */}
            <div className="pt-4 border-t border-slate-800">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                Technical Skills & Technologies ({skills.length})
              </label>

              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="Add skill (e.g., Python, FastAPI, Docker, AWS)..."
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="flex items-center gap-1 rounded-xl bg-slate-800 border border-slate-700 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-1">
                {skills.map((s, idx) => (
                  <span
                    key={idx}
                    className="flex items-center gap-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 text-xs font-medium text-indigo-300"
                  >
                    <span>{s}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(s)}
                      className="text-slate-400 hover:text-rose-400 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:from-indigo-500 hover:to-indigo-600 active:scale-95 transition-all cursor-pointer disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Master Resume & Upload */}
        <div className="space-y-6">
          {/* Resume Upload Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Upload className="h-5 w-5 text-indigo-400" />
              Master Resume Document
            </h2>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Upload your official master resume (PDF or DOCX). YC AI parses skills and attaches this exact document to approved emails.
            </p>

            <div className="relative border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-2xl p-6 text-center transition-all bg-slate-950/40 cursor-pointer">
              <input
                type="file"
                accept=".pdf,.docx,.doc"
                onChange={handleFileChange}
                disabled={uploading}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <FileText className="mx-auto h-8 w-8 text-indigo-400 mb-2" />
              <p className="text-xs font-semibold text-slate-200">
                {uploading ? 'Parsing Resume...' : 'Drop your resume here or click to browse'}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">Supports PDF, DOCX (Max 15MB)</p>
            </div>

            {candidate.resume_filename && (
              <div className="mt-4 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5 truncate">
                  <FileText className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                  <div className="truncate">
                    <p className="font-semibold text-slate-200 truncate">{candidate.resume_filename}</p>
                    <p className="text-[10px] text-emerald-400">Master Resume Active</p>
                  </div>
                </div>
                <CheckCircle className="h-4 w-4 text-emerald-400 flex-shrink-0" />
              </div>
            )}
          </div>

          {/* Privacy & Anti-Fabrication Safeguard */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-slate-200">
              <AlertCircle className="h-4 w-4 text-indigo-400" />
              <span>Resume Integrity Policy</span>
            </div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              YC AI strictly respects your actual academic history and technical accomplishments. It will never fabricate grades, certifications, or professional roles on your behalf.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
