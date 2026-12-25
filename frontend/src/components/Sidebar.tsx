import React from 'react';
import {
  LayoutDashboard,
  Compass,
  Star,
  FileText,
  MailCheck,
  Mail,
  Briefcase,
  BarChart3,
  CalendarClock,
  Users,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  pendingApprovalsCount: number;
  recommendedCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  pendingApprovalsCount,
  recommendedCount,
}) => {
  const menuItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'discover', label: 'Discover Internships', icon: Compass },
    {
      id: 'recommended',
      label: 'Recommended for Me',
      icon: Star,
      badge: recommendedCount > 0 ? recommendedCount : undefined,
      badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    },
    { id: 'resume', label: 'Resume Manager', icon: FileText },
    {
      id: 'approvals',
      label: 'Email Approval Centre',
      icon: MailCheck,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30 animate-pulse',
      highlight: true,
    },
    { id: 'gmail', label: 'Gmail Connection', icon: Mail },
    { id: 'applications', label: 'My Applications', icon: Briefcase },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'schedule', label: 'Settings & Schedule', icon: CalendarClock },
    { id: 'friends', label: 'Friends & Contacts', icon: Users },
  ];

  return (
    <aside className="w-64 flex-shrink-0 border-r border-slate-800 bg-slate-900/60 p-4 flex flex-col justify-between">
      <div className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Navigation
        </div>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-600/20'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 transition-transform group-hover:scale-110 ${
                    isActive ? 'text-white' : item.highlight ? 'text-amber-400' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span
                  className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Safety Notice in Sidebar */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-400 space-y-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-slate-200">
          <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
          Explicit Approval Rule
        </div>
        <p className="text-[11px] leading-relaxed text-slate-400">
          Zero automated email sends. Every single application email requires your manual inspection and approval.
        </p>
      </div>
    </aside>
  );
};
