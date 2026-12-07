import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  Database,
  Download,
  HardDrive,
  LogIn,
  LogOut,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { checkBackendHealth } from '../../lib/apiClient';
import type { StorageMode } from '../../types/marketing';

interface SettingsViewProps {
  user: User | null;
  storageMode: StorageMode;
  firebaseConfigured: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSwitchStorageMode: (mode: StorageMode) => void;
  onResetDemoWorkspace: () => void;
  onSeedDemoToCloud: () => Promise<void>;
  onExportCsv: () => void;
  onExportPdf: () => void;
}

export function SettingsView({
  user,
  storageMode,
  firebaseConfigured,
  onSignInGoogle,
  onSignOut,
  onSwitchStorageMode,
  onResetDemoWorkspace,
  onSeedDemoToCloud,
  onExportCsv,
  onExportPdf,
}: SettingsViewProps) {
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    let active = true;
    checkBackendHealth()
      .then((res) => {
        if (active) setAiAvailable(res.aiConfigured);
      })
      .catch(() => {
        if (active) setAiAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAuthAction = async () => {
    setAuthBusy(true);
    try {
      if (user) {
        await onSignOut();
      } else {
        await onSignInGoogle();
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSeedCloud = async () => {
    setSeeding(true);
    try {
      await onSeedDemoToCloud();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Settings</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage your Firebase account, switch between Cloud Firestore and Demo Mode, and export reports.
        </p>
      </div>

      {/* Account & Firebase Cloud Sync */}
      <section className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Cloud className="w-4 h-4 text-teal-400" />
              <span>Firebase Authentication & Cloud Firestore</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {user
                ? `Signed in as ${user.displayName || user.email} (${user.email}). Your profiles, campaigns, content kits, and saved offers persist securely in Firebase Firestore.`
                : 'Sign in with Google to save your business profile, AI content library, and campaigns persistently across devices in Firebase Firestore.'}
            </p>
          </div>

          <button
            type="button"
            disabled={authBusy || !firebaseConfigured}
            onClick={() => void handleAuthAction()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            {user ? <LogOut className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            {authBusy ? 'Please wait...' : user ? 'Sign Out' : 'Sign In with Google'}
          </button>
        </div>

        {user && (
          <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-slate-200">Active Storage Mode</p>
              <p className="text-xs text-slate-400">
                Toggle between your private Firebase Firestore database and browser-local Demo Mode for presentations.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#080E1E] border border-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => onSwitchStorageMode('firebase')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  storageMode === 'firebase' ? 'bg-teal-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Firebase Firestore
              </button>
              <button
                type="button"
                onClick={() => onSwitchStorageMode('demo-local')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  storageMode === 'demo-local' ? 'bg-amber-400 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Demo Mode (Local)
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Judge Demo Mode Controls */}
      <section className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <HardDrive className="w-4 h-4 text-amber-400" />
          <span>Demo Mode & Sample Business (Rehan Fashion Store)</span>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Demo Mode pre-populates <strong className="text-slate-200">Rehan Fashion Store (Bidar, Karnataka)</strong> with editable products, sample campaigns, and clearly labeled DEMO DATA metrics stored in your browser.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onResetDemoWorkspace}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Local Demo Data
          </button>

          {user && storageMode === 'firebase' && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedCloud()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-teal-200 bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              {seeding ? 'Loading Demo into Cloud...' : 'Load Rehan Fashion Store into My Cloud Account'}
            </button>
          )}
        </div>
      </section>

      {/* Data Export & AI Service Info */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Download className="w-4 h-4 text-purple-400" />
            <span>Export Reports</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Download your campaign metrics as a spreadsheet-ready CSV or a formatted executive PDF marketing report.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onExportCsv}
              className="px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              Download Campaigns CSV
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className="px-3.5 py-2 text-xs font-semibold text-slate-950 bg-teal-500 hover:bg-teal-400 rounded-lg transition-colors cursor-pointer"
            >
              Download PDF Report
            </button>
          </div>
        </div>

        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            <span>Server-Side Gemini Architecture</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            All Gemini AI calls run strictly through the Node.js Express backend using server-side environment secrets. No API keys are ever sent to browser JavaScript.
          </p>
          <p className="text-xs font-medium text-slate-300">
            Backend Gemini Service:{' '}
            <span className={aiAvailable ? 'text-teal-300' : aiAvailable === false ? 'text-amber-300' : 'text-slate-400'}>
              {aiAvailable === null
                ? 'Checking...'
                : aiAvailable
                  ? 'Ready'
                  : 'Waiting for server GEMINI_API_KEY configuration'}
            </span>
          </p>
        </div>
      </section>
    </div>
  );
}
