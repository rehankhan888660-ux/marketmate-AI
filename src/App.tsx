import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { LogIn, Menu, Search, UserCheck } from 'lucide-react';
import { auth, firebaseConfigured, googleProvider } from './lib/firebase';
import {
  createCampaignInFirestore,
  createContentInFirestore,
  createSavedOfferInFirestore,
  deleteCampaignInFirestore,
  deleteContentInFirestore,
  deleteSavedOfferInFirestore,
  fetchFirebaseWorkspace,
  loadLocalWorkspace,
  resetLocalWorkspace,
  saveBusinessProfileToFirestore,
  saveLocalWorkspace,
  updateCampaignDetailsInFirestore,
  updateCampaignMetricsInFirestore,
} from './lib/storageService';
import { exportCampaignsCsv, exportMarketingReportPdf } from './lib/exportUtils';
import {
  DEMO_BUSINESS_PROFILE,
  DEMO_CAMPAIGNS,
  DEMO_GENERATED_CONTENTS,
  DEMO_SAVED_OFFERS,
} from './data/demoData';
import type {
  AiRecommendationReport,
  BusinessProfile,
  Campaign,
  CampaignStatus,
  CustomerSegment,
  GeneratedContent,
  NavSection,
  SavedOffer,
  StorageMode,
  ToastMessage,
} from './types/marketing';
import { NAV_ITEMS, Sidebar } from './components/Sidebar';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ToastStack } from './components/ToastStack';
import { OverviewView } from './components/views/OverviewView';
import { BusinessProfileView } from './components/views/BusinessProfileView';
import { ContentStudioView } from './components/views/ContentStudioView';
import { CampaignPlannerView } from './components/views/CampaignPlannerView';
import { CustomerInsightsView } from './components/views/CustomerInsightsView';
import { OffersView } from './components/views/OffersView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { RecommendationsView } from './components/views/RecommendationsView';
import { SettingsView } from './components/views/SettingsView';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [storageMode, setStorageMode] = useState<StorageMode>('demo-local');
  const [profileExistsInCloud, setProfileExistsInCloud] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  const initialLocal = loadLocalWorkspace();
  const [profile, setProfile] = useState<BusinessProfile>(initialLocal.profile);
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialLocal.campaigns);
  const [contents, setContents] = useState<GeneratedContent[]>(initialLocal.contents);
  const [offers, setOffers] = useState<SavedOffer[]>(initialLocal.offers);
  const [aiReport, setAiReport] = useState<AiRecommendationReport | null>(null);
  const [studioPrefill, setStudioPrefill] = useState<{ targetAudience?: string; platform?: string } | null>(null);
  const [campaignPrefill, setCampaignPrefill] = useState<{ targetAudience?: string; platform?: string } | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load workspace from Firebase when signed in + firebase mode
  const loadCloudData = useCallback(
    async (uid: string) => {
      setWorkspaceLoading(true);
      try {
        const data = await fetchFirebaseWorkspace(uid);
        if (data.profile) {
          setProfile(data.profile);
          setProfileExistsInCloud(true);
        } else {
          // Present editable Rehan Fashion Store starter template until user saves to Firestore
          setProfile({ ...DEMO_BUSINESS_PROFILE, ownerId: uid });
          setProfileExistsInCloud(false);
        }
        setCampaigns(data.campaigns);
        setContents(data.contents);
        setOffers(data.offers);
      } catch (err) {
        console.error('Failed loading Firebase workspace:', err);
        notify(
          'error',
          'Cloud sync issue',
          'Could not read your Firebase workspace. Switched to Local Demo Mode.'
        );
        setStorageMode('demo-local');
      } finally {
        setWorkspaceLoading(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (!firebaseConfigured) {
      setAuthReady(true);
      setStorageMode('demo-local');
      return;
    }
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        setStorageMode('firebase');
        void loadCloudData(fbUser.uid);
      } else {
        setStorageMode('demo-local');
        const local = loadLocalWorkspace();
        setProfile(local.profile);
        setCampaigns(local.campaigns);
        setContents(local.contents);
        setOffers(local.offers);
        setProfileExistsInCloud(false);
      }
    });
    return unsub;
  }, [loadCloudData]);

  // Persist local demo state automatically when in demo-local mode
  useEffect(() => {
    if (storageMode === 'demo-local') {
      saveLocalWorkspace({ profile, campaigns, contents, offers });
    }
  }, [storageMode, profile, campaigns, contents, offers]);

  const handleSignInGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('success', 'Signed in with Google', 'Connected to your private Firebase Firestore workspace.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.';
      notify('error', 'Sign-in failed', msg);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    notify('info', 'Signed out', 'Switched back to Local Demo Mode.');
  };

  const handleSwitchStorageMode = (mode: StorageMode) => {
    if (mode === 'firebase' && user) {
      setStorageMode('firebase');
      void loadCloudData(user.uid);
      notify('info', 'Switched to Firebase Firestore');
    } else {
      setStorageMode('demo-local');
      const local = loadLocalWorkspace();
      setProfile(local.profile);
      setCampaigns(local.campaigns);
      setContents(local.contents);
      setOffers(local.offers);
      notify('info', 'Switched to Local Demo Mode', 'Changes are stored in browser localStorage.');
    }
  };

  // --- CRUD Handlers ---

  const handleSaveProfile = async (
    updated: Omit<BusinessProfile, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (storageMode === 'firebase' && user) {
      const saved = await saveBusinessProfileToFirestore(user.uid, updated, profileExistsInCloud);
      setProfile(saved);
      setProfileExistsInCloud(true);
      notify('success', 'Business profile saved', 'Stored persistently in Firebase Firestore.');
    } else {
      const now = new Date().toISOString();
      setProfile((prev) => ({
        ...updated,
        ownerId: 'demo-user',
        createdAt: prev.createdAt || now,
        updatedAt: now,
      }));
      notify('success', 'Business profile saved', 'Persisted in Local Demo Mode (browser storage).');
    }
  };

  const handleSaveContent = async (
    input: Omit<GeneratedContent, 'id' | 'ownerId' | 'createdAt'>
  ) => {
    if (storageMode === 'firebase' && user) {
      const created = await createContentInFirestore(user.uid, input);
      setContents((prev) => [created, ...prev]);
      notify('success', 'Content saved to cloud', 'Added to your Firestore content library.');
    } else {
      const localItem: GeneratedContent = {
        ...input,
        id: `local-cnt-${Date.now()}`,
        ownerId: 'demo-user',
        createdAt: new Date().toISOString(),
      };
      setContents((prev) => [localItem, ...prev]);
      notify('success', 'Content saved locally', 'Added to your Demo Mode content library.');
    }
  };

  const requestDeleteContent = (id: string) => {
    setConfirmState({
      open: true,
      title: 'Delete Saved Content?',
      description: 'This generated marketing kit will be permanently removed from your library.',
      confirmLabel: 'Delete Content',
      danger: true,
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        void (async () => {
          try {
            if (storageMode === 'firebase' && user) {
              await deleteContentInFirestore(id);
            }
            setContents((prev) => prev.filter((item) => item.id !== id));
            notify('info', 'Content deleted');
          } catch (err) {
            notify('error', 'Delete failed', err instanceof Error ? err.message : 'Unable to delete item.');
          }
        })();
      },
    });
  };

  const handleCreateCampaign = async (
    input: Omit<Campaign, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    if (storageMode === 'firebase' && user) {
      const created = await createCampaignInFirestore(user.uid, input);
      setCampaigns((prev) => [created, ...prev]);
      notify('success', 'Campaign saved to Firestore', `"${created.name}" is now in your campaign history.`);
    } else {
      const now = new Date().toISOString();
      const created: Campaign = {
        ...input,
        id: `local-cmp-${Date.now()}`,
        ownerId: 'demo-user',
        createdAt: now,
        updatedAt: now,
      };
      setCampaigns((prev) => [created, ...prev]);
      notify('success', 'Campaign saved locally', `"${created.name}" is saved in Demo Mode.`);
    }
  };

  const handleUpdateCampaign = async (updated: Campaign) => {
    if (storageMode === 'firebase' && user) {
      const saved = await updateCampaignDetailsInFirestore(updated);
      setCampaigns((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
      notify('success', 'Campaign updated', 'Changes synced to Firebase Firestore.');
    } else {
      const stamped = { ...updated, updatedAt: new Date().toISOString() };
      setCampaigns((prev) => prev.map((c) => (c.id === stamped.id ? stamped : c)));
      notify('success', 'Campaign updated locally');
    }
  };

  const handleUpdateMetrics = async (
    camp: Campaign,
    metrics: {
      reach: number;
      engagement: number;
      clicks: number;
      conversions: number;
      spend: number;
      status: CampaignStatus;
      isDemoData: boolean;
    }
  ) => {
    if (storageMode === 'firebase' && user) {
      const saved = await updateCampaignMetricsInFirestore(camp, metrics);
      setCampaigns((prev) => prev.map((c) => (c.id === saved.id ? saved : c)));
      notify('success', 'Campaign metrics updated', 'Saved in Firebase Firestore.');
    } else {
      const updated = { ...camp, ...metrics, updatedAt: new Date().toISOString() };
      setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      notify('success', 'Campaign metrics updated', 'Analytics charts refreshed.');
    }
  };

  const requestDeleteCampaign = (id: string) => {
    const target = campaigns.find((c) => c.id === id);
    setConfirmState({
      open: true,
      title: 'Delete Campaign?',
      description: `Permanently delete "${target?.name ?? 'this campaign'}" and its tracked results?`,
      confirmLabel: 'Delete Campaign',
      danger: true,
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        void (async () => {
          try {
            if (storageMode === 'firebase' && user) {
              await deleteCampaignInFirestore(id);
            }
            setCampaigns((prev) => prev.filter((c) => c.id !== id));
            notify('info', 'Campaign deleted');
          } catch (err) {
            notify('error', 'Delete failed', err instanceof Error ? err.message : 'Could not delete campaign.');
          }
        })();
      },
    });
  };

  const handleSaveOffer = async (
    input: Omit<SavedOffer, 'id' | 'ownerId' | 'createdAt'>
  ) => {
    if (storageMode === 'firebase' && user) {
      const saved = await createSavedOfferInFirestore(user.uid, input);
      setOffers((prev) => [saved, ...prev]);
      notify('success', 'Offer saved to Firestore');
    } else {
      const created: SavedOffer = {
        ...input,
        id: `local-ofr-${Date.now()}`,
        ownerId: 'demo-user',
        createdAt: new Date().toISOString(),
      };
      setOffers((prev) => [created, ...prev]);
      notify('success', 'Offer saved locally');
    }
  };

  const requestDeleteOffer = (id: string) => {
    setConfirmState({
      open: true,
      title: 'Delete Saved Offer?',
      description: 'Remove this promotional offer from your saved archive?',
      confirmLabel: 'Delete Offer',
      danger: true,
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        void (async () => {
          try {
            if (storageMode === 'firebase' && user) {
              await deleteSavedOfferInFirestore(id);
            }
            setOffers((prev) => prev.filter((o) => o.id !== id));
            notify('info', 'Saved offer deleted');
          } catch (err) {
            notify('error', 'Delete failed', err instanceof Error ? err.message : 'Unable to delete offer.');
          }
        })();
      },
    });
  };

  const handleAdoptNextCampaign = async (next: AiRecommendationReport['nextCampaign']) => {
    await handleCreateCampaign({
      name: next.title,
      product: profile.products.split(',')[0]?.trim() || profile.products,
      targetAudience: profile.targetAudience,
      objective: next.objective,
      budget: next.estimatedBudget,
      duration: '14 days',
      platform: next.platform,
      status: 'Draft',
      strategy: next.rationale,
      description: `AI-recommended next campaign for ${profile.businessName}.`,
      suggestedContent: next.actionSteps.join('\n'),
      recommendedPlatform: next.platform,
      schedule: 'Follow the prioritized action steps across 2 weeks.',
      budgetAllocation: `Estimated total budget: INR ${next.estimatedBudget.toLocaleString('en-IN')}.`,
      successMetrics: ['Track local reach', 'Track WhatsApp & Instagram inquiries', 'Track in-store conversions'],
      reach: 0,
      engagement: 0,
      clicks: 0,
      conversions: 0,
      spend: 0,
      isDemoData: false,
    });
    setActiveSection('campaigns');
  };

  const requestResetDemoWorkspace = () => {
    setConfirmState({
      open: true,
      title: 'Reset Local Demo Workspace?',
      description:
        'Restore the default Rehan Fashion Store (Bidar, Karnataka) demo profile, campaigns, and content library in local Demo Mode.',
      confirmLabel: 'Reset Demo Data',
      danger: false,
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        const fresh = resetLocalWorkspace();
        if (storageMode === 'demo-local') {
          setProfile(fresh.profile);
          setCampaigns(fresh.campaigns);
          setContents(fresh.contents);
          setOffers(fresh.offers);
        }
        notify('success', 'Demo workspace restored', 'Rehan Fashion Store sample data is ready.');
      },
    });
  };

  const handleSeedDemoToCloud = async () => {
    if (!user) return;
    try {
      const savedProfile = await saveBusinessProfileToFirestore(
        user.uid,
        {
          businessName: DEMO_BUSINESS_PROFILE.businessName,
          category: DEMO_BUSINESS_PROFILE.category,
          description: DEMO_BUSINESS_PROFILE.description,
          location: DEMO_BUSINESS_PROFILE.location,
          products: DEMO_BUSINESS_PROFILE.products,
          targetAudience: DEMO_BUSINESS_PROFILE.targetAudience,
          monthlyBudget: DEMO_BUSINESS_PROFILE.monthlyBudget,
          preferredPlatforms: DEMO_BUSINESS_PROFILE.preferredPlatforms,
          isDemoData: true,
        },
        profileExistsInCloud
      );
      setProfile(savedProfile);
      setProfileExistsInCloud(true);

      const seededCamps: Campaign[] = [];
      for (const demoCamp of DEMO_CAMPAIGNS) {
        const { id: _id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest } = demoCamp;
        const created = await createCampaignInFirestore(user.uid, rest);
        seededCamps.push(created);
      }
      setCampaigns((prev) => [...seededCamps, ...prev]);

      const demoCnt = DEMO_GENERATED_CONTENTS[0];
      if (demoCnt) {
        const { id: _id, ownerId: _o, createdAt: _c, ...rest } = demoCnt;
        const createdCnt = await createContentInFirestore(user.uid, rest);
        setContents((prev) => [createdCnt, ...prev]);
      }

      const demoOffer = DEMO_SAVED_OFFERS[0];
      if (demoOffer) {
        const { id: _id, ownerId: _o, createdAt: _c, ...rest } = demoOffer;
        const createdOfr = await createSavedOfferInFirestore(user.uid, rest);
        setOffers((prev) => [createdOfr, ...prev]);
      }

      notify('success', 'Demo data loaded to cloud', 'Rehan Fashion Store is now saved in your Firestore account.');
    } catch (err) {
      notify('error', 'Cloud seed failed', err instanceof Error ? err.message : 'Unable to seed cloud account.');
    }
  };

  const handleExportCsv = () => {
    exportCampaignsCsv(profile, campaigns);
    notify('success', 'CSV exported', 'Downloaded campaigns spreadsheet.');
  };

  const handleExportPdf = () => {
    exportMarketingReportPdf({ profile, campaigns, recommendation: aiReport });
    notify('success', 'PDF report exported', 'Downloaded formatted marketing report.');
  };

  const activeNavMeta = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#070C1B] text-slate-100 flex">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        businessName={profile.businessName}
        storageMode={storageMode}
        isDemoProfile={profile.isDemoData}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#070C1B]/90 backdrop-blur-md border-b border-slate-800/80 px-4 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Mobile drawer trigger + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">MARKETMATE AI</span>
              <span className="hidden sm:inline text-slate-700" aria-hidden="true">/</span>
              <span className="font-display font-semibold text-white truncate">
                {activeNavMeta.label}
              </span>
            </div>
          </div>

          {/* Center: Global Search */}
          <div className="hidden md:block flex-1 max-w-sm">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search campaigns, content, segments..."
                aria-label="Search workspace"
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg bg-[#0F172A] border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
              />
            </div>
          </div>

          {/* Right: Single Primary Account Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => setActiveSection('settings')}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-slate-800 text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5 text-teal-400" />
                <span className="max-w-[140px] truncate">{user.displayName || user.email}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!authReady || !firebaseConfigured}
                onClick={() => void handleSignInGoogle()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In with Google
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-8 max-w-[1360px] w-full mx-auto">
          {workspaceLoading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-teal-400 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-slate-400">Syncing your Firebase Firestore workspace...</p>
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewView
                  profile={profile}
                  campaigns={campaigns}
                  contents={contents}
                  offers={offers}
                  storageMode={storageMode}
                  searchQuery={globalSearch}
                  onNavigate={setActiveSection}
                  onExportCsv={handleExportCsv}
                  onExportPdf={handleExportPdf}
                />
              )}

              {activeSection === 'profile' && (
                <BusinessProfileView
                  profile={profile}
                  storageMode={storageMode}
                  onSaveProfile={handleSaveProfile}
                />
              )}

              {activeSection === 'content' && (
                <ContentStudioView
                  profile={profile}
                  savedContents={contents}
                  globalSearch={globalSearch}
                  prefill={studioPrefill}
                  onClearPrefill={() => setStudioPrefill(null)}
                  onSaveContent={handleSaveContent}
                  onDeleteContent={requestDeleteContent}
                  onNotify={notify}
                />
              )}

              {activeSection === 'campaigns' && (
                <CampaignPlannerView
                  profile={profile}
                  campaigns={campaigns}
                  globalSearch={globalSearch}
                  prefill={campaignPrefill}
                  onClearPrefill={() => setCampaignPrefill(null)}
                  onCreateCampaign={handleCreateCampaign}
                  onUpdateCampaign={handleUpdateCampaign}
                  onDeleteCampaign={requestDeleteCampaign}
                  onNotify={notify}
                />
              )}

              {activeSection === 'insights' && (
                <CustomerInsightsView
                  profile={profile}
                  globalSearch={globalSearch}
                  onStartContentForSegment={(seg: CustomerSegment) => {
                    setStudioPrefill({
                      targetAudience: `${seg.name} (${seg.interests.slice(0, 2).join(', ')})`,
                      platform: seg.recommendedPlatform,
                    });
                    setActiveSection('content');
                    notify('info', `Pre-filled for ${seg.name}`, 'Target audience and platform loaded in AI Content Studio.');
                  }}
                  onStartCampaignForSegment={(seg: CustomerSegment) => {
                    setCampaignPrefill({
                      targetAudience: seg.name,
                      platform: seg.recommendedPlatform,
                    });
                    setActiveSection('campaigns');
                    notify('info', `Pre-filled for ${seg.name}`, 'Target audience and platform loaded in Campaign Planner.');
                  }}
                  onNotify={notify}
                />
              )}

              {activeSection === 'offers' && (
                <OffersView
                  profile={profile}
                  savedOffers={offers}
                  globalSearch={globalSearch}
                  onSaveOffer={handleSaveOffer}
                  onDeleteOffer={requestDeleteOffer}
                  onNotify={notify}
                />
              )}

              {activeSection === 'analytics' && (
                <AnalyticsView
                  campaigns={campaigns}
                  globalSearch={globalSearch}
                  onUpdateMetrics={handleUpdateMetrics}
                  onExportCsv={handleExportCsv}
                  onExportPdf={handleExportPdf}
                />
              )}

              {activeSection === 'recommendations' && (
                <RecommendationsView
                  profile={profile}
                  campaigns={campaigns}
                  report={aiReport}
                  onReportGenerated={setAiReport}
                  onAdoptNextCampaign={handleAdoptNextCampaign}
                  onExportPdf={handleExportPdf}
                  onNotify={notify}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsView
                  user={user}
                  storageMode={storageMode}
                  firebaseConfigured={firebaseConfigured}
                  onSignInGoogle={handleSignInGoogle}
                  onSignOut={handleSignOut}
                  onSwitchStorageMode={handleSwitchStorageMode}
                  onResetDemoWorkspace={requestResetDemoWorkspace}
                  onSeedDemoToCloud={handleSeedDemoToCloud}
                  onExportCsv={handleExportCsv}
                  onExportPdf={handleExportPdf}
                />
              )}
            </>
          )}
        </main>
      </div>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        danger={confirmState.danger}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
