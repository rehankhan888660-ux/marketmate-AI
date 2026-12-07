import {
  BarChart3,
  Building2,
  Cloud,
  HardDrive,
  LayoutDashboard,
  Lightbulb,
  Megaphone,
  Percent,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import type { NavSection, StorageMode } from '../types/marketing';

export const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Business Profile', icon: Building2 },
  { id: 'content', label: 'AI Content Studio', icon: Sparkles },
  { id: 'campaigns', label: 'Campaign Planner', icon: Megaphone },
  { id: 'insights', label: 'Customer Insights', icon: Users },
  { id: 'offers', label: 'Offers & Discounts', icon: Percent },
  { id: 'analytics', label: 'Marketing Analytics', icon: BarChart3 },
  { id: 'recommendations', label: 'AI Recommendations', icon: Lightbulb },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  businessName: string;
  storageMode: StorageMode;
  isDemoProfile: boolean;
}

export function Sidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  businessName,
  storageMode,
  isDemoProfile,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-[#0A1124] border-r border-slate-800/90">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-800/80 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelect('overview');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-400 rounded-md"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="8" fill="url(#mmGrad)" />
            <path
              d="M8 22V11L13.5 17.5L19 11V22M23.5 11L25.5 22M21 18H25.2"
              stroke="#070C1B"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <defs>
              <linearGradient id="mmGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#2DD4BF" />
                <stop offset="1" stopColor="#A78BFA" />
              </linearGradient>
            </defs>
          </svg>
          <span className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap">
            MARKETMATE AI
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden text-slate-400 hover:text-white p-1.5 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Active Business Summary */}
      <div className="px-5 py-3.5 border-b border-slate-800/70">
        <p className="text-xs text-slate-400 truncate">Active workspace</p>
        <p className="text-sm font-semibold text-slate-100 truncate mt-0.5">
          {businessName || 'Set up your business'}
        </p>
        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
          {storageMode === 'firebase' ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span className="text-teal-300/90">Firestore Cloud Sync</span>
            </>
          ) : (
            <>
              <HardDrive className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-amber-300/90">Local Demo Mode</span>
            </>
          )}
          {isDemoProfile && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-slate-400">Demo Data</span>
            </>
          )}
        </p>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              aria-current={active ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-teal-500/18 to-purple-500/12 text-teal-200 border border-teal-500/25'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-300' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Quiet Footer */}
      <div className="px-5 py-3.5 border-t border-slate-800/80 text-xs text-slate-500">
        Smart Marketing Assistant for Small Businesses
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
