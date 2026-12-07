import {
  ArrowRight,
  BarChart3,
  Building2,
  Download,
  Lightbulb,
  Megaphone,
  Percent,
  Sparkles,
  Users,
} from 'lucide-react';
import type {
  BusinessProfile,
  Campaign,
  GeneratedContent,
  NavSection,
  SavedOffer,
  StorageMode,
} from '../../types/marketing';

interface OverviewViewProps {
  profile: BusinessProfile;
  campaigns: Campaign[];
  contents: GeneratedContent[];
  offers: SavedOffer[];
  storageMode: StorageMode;
  searchQuery: string;
  onNavigate: (section: NavSection) => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
}

export function OverviewView({
  profile,
  campaigns,
  contents,
  offers,
  storageMode,
  searchQuery,
  onNavigate,
  onExportCsv,
  onExportPdf,
}: OverviewViewProps) {
  const q = searchQuery.trim().toLowerCase();
  const filteredCampaigns = q
    ? campaigns.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.product.toLowerCase().includes(q) ||
          c.platform.toLowerCase().includes(q)
      )
    : campaigns;

  const filteredContents = q
    ? contents.filter(
        (c) =>
          c.productName.toLowerCase().includes(q) ||
          c.platform.toLowerCase().includes(q) ||
          c.language.toLowerCase().includes(q) ||
          c.caption.toLowerCase().includes(q)
      )
    : contents;

  const totals = campaigns.reduce(
    (acc, c) => ({
      reach: acc.reach + c.reach,
      engagement: acc.engagement + c.engagement,
      clicks: acc.clicks + c.clicks,
      conversions: acc.conversions + c.conversions,
      spend: acc.spend + c.spend,
    }),
    { reach: 0, engagement: 0, clicks: 0, conversions: 0, spend: 0 }
  );

  const ctr = totals.reach > 0 ? ((totals.clicks / totals.reach) * 100).toFixed(2) : '0.00';
  const cvr = totals.clicks > 0 ? ((totals.conversions / totals.clicks) * 100).toFixed(2) : '0.00';
  const hasDemoCampaigns = campaigns.some((c) => c.isDemoData);

  const quickActions: Array<{
    title: string;
    description: string;
    section: NavSection;
    icon: typeof Sparkles;
  }> = [
    {
      title: 'AI Content Studio',
      description: 'Generate English, Hindi & Kannada captions, headlines, hashtags, and Reel scripts.',
      section: 'content',
      icon: Sparkles,
    },
    {
      title: 'Campaign Planner',
      description: 'Build structured local campaigns with budget splits, schedules, and KPIs.',
      section: 'campaigns',
      icon: Megaphone,
    },
    {
      title: 'Customer Insights',
      description: 'Explore high-intent buyer groups, habits, and best platforms to reach them.',
      section: 'insights',
      icon: Users,
    },
    {
      title: 'Offers & Discounts',
      description: 'Design margin-safe bundles, seasonal promos, loyalty perks, and festival offers.',
      section: 'offers',
      icon: Percent,
    },
    {
      title: 'Marketing Analytics',
      description: 'Track reach, engagement, CTR, conversions, and log real campaign results.',
      section: 'analytics',
      icon: BarChart3,
    },
    {
      title: 'AI Recommendations',
      description: 'Audit your performance data to spot quick wins and plan your next campaign.',
      section: 'recommendations',
      icon: Lightbulb,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#0F1B38] via-[#0F172A] to-[#1A1338] border border-slate-800/90 p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="text-teal-300 font-medium">{profile.category || 'Small Business'}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.location || 'Location not set'}</span>
              {profile.isDemoData && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 font-medium">Editable Demo Business</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{storageMode === 'firebase' ? 'Saved in Firebase Firestore' : 'Saved locally in Demo Mode'}</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              Welcome back, {profile.businessName || 'Business Owner'}
            </h1>
            <p className="text-sm lg:text-base text-slate-300 leading-relaxed">
              {profile.description ||
                'Complete your business profile so MARKETMATE AI can tailor captions, campaigns, customer segments, and discount strategies to your local market.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('content')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Create AI Content
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              Edit Business Profile
            </button>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section aria-label="Performance summary">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="text-sm font-semibold text-slate-200">Workspace Summary</span>
            {hasDemoCampaigns && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">Includes clearly labeled DEMO DATA metrics</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#0F172A] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#0F172A] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export PDF Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5">
            <p className="text-xs text-slate-400">Active & Planned Campaigns</p>
            <p className="text-2xl font-bold text-white font-mono tabular-nums mt-2">
              {campaigns.length}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              {campaigns.filter((c) => c.status === 'Active').length} active · ₹
              {totals.spend.toLocaleString('en-IN')} est. spend
            </p>
          </div>

          <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5">
            <p className="text-xs text-slate-400">
              Total Campaign Reach {hasDemoCampaigns ? '(Demo)' : ''}
            </p>
            <p className="text-2xl font-bold text-teal-300 font-mono tabular-nums mt-2">
              {totals.reach.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              {totals.engagement.toLocaleString('en-IN')} total engagements
            </p>
          </div>

          <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5">
            <p className="text-xs text-slate-400">Click-Through & Conversion</p>
            <p className="text-2xl font-bold text-purple-300 font-mono tabular-nums mt-2">
              {ctr}% <span className="text-sm font-normal text-slate-400">CTR</span>
            </p>
            <p className="text-xs text-slate-400 mt-1.5 font-mono tabular-nums">
              {cvr}% CVR · {totals.conversions.toLocaleString('en-IN')} conversions
            </p>
          </div>

          <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5">
            <p className="text-xs text-slate-400">Saved AI Assets</p>
            <p className="text-2xl font-bold text-white font-mono tabular-nums mt-2">
              {contents.length + offers.length}
            </p>
            <p className="text-xs text-slate-400 mt-1.5">
              {contents.length} content kits · {offers.length} saved offers
            </p>
          </div>
        </div>
      </section>

      {/* Workflow Launch Grid */}
      <section>
        <h2 className="text-base font-semibold text-slate-100 mb-3">Marketing Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.section}
                type="button"
                onClick={() => onNavigate(item.section)}
                className="group text-left bg-[#0F172A] hover:bg-[#131E38] border border-slate-800/90 hover:border-teal-500/40 rounded-xl p-5 transition-colors cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Icon className="w-5 h-5 text-teal-400" />
                    <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-teal-300 transition-colors" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-100">{item.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activity Split */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Campaigns */}
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Recent Campaigns</h2>
            <button
              type="button"
              onClick={() => onNavigate('campaigns')}
              className="text-xs font-medium text-teal-400 hover:text-teal-300 cursor-pointer"
            >
              Manage all
            </button>
          </div>

          {filteredCampaigns.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-400">No matching campaigns yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('campaigns')}
                className="text-xs font-medium text-teal-400 hover:text-teal-300 cursor-pointer"
              >
                Plan your first campaign
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {filteredCampaigns.slice(0, 4).map((camp) => (
                <div
                  key={camp.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">{camp.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {camp.platform} · {camp.status}
                      {camp.isDemoData ? ' · DEMO DATA' : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <p className="text-sm font-semibold text-slate-200">
                      ₹{camp.budget.toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-slate-400">
                      {camp.reach.toLocaleString('en-IN')} reach
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Saved Content */}
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">Saved AI Content Kits</h2>
            <button
              type="button"
              onClick={() => onNavigate('content')}
              className="text-xs font-medium text-teal-400 hover:text-teal-300 cursor-pointer"
            >
              Open studio
            </button>
          </div>

          {filteredContents.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-400">No saved content kits yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('content')}
                className="text-xs font-medium text-teal-400 hover:text-teal-300 cursor-pointer"
              >
                Generate your first caption
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {filteredContents.slice(0, 4).map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-100 truncate">{item.productName}</p>
                    <span className="text-xs text-slate-400 shrink-0">
                      {item.platform} · {item.language}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {item.caption}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
