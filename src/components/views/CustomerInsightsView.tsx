import { useState } from 'react';
import { Info, Loader2, Search, Sparkles } from 'lucide-react';
import { generateCustomerSegments } from '../../lib/apiClient';
import { DEMO_CUSTOMER_SEGMENTS } from '../../data/demoData';
import type { BusinessProfile, CustomerSegment } from '../../types/marketing';

interface CustomerInsightsViewProps {
  profile: BusinessProfile;
  globalSearch: string;
  onStartContentForSegment: (segment: CustomerSegment) => void;
  onStartCampaignForSegment: (segment: CustomerSegment) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function CustomerInsightsView({
  profile,
  globalSearch,
  onStartContentForSegment,
  onStartCampaignForSegment,
  onNotify,
}: CustomerInsightsViewProps) {
  const [segments, setSegments] = useState<CustomerSegment[]>(DEMO_CUSTOMER_SEGMENTS);
  const [note, setNote] = useState(
    'SAMPLE / ESTIMATED AUDIENCE DATA: Real customer CRM records are not connected. These buyer groups are clearly labeled sample profiles for Rehan Fashion Store until you generate custom AI segments for your profile.'
  );
  const [isAiGenerated, setIsAiGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localSearch, setLocalSearch] = useState('');

  const handleGenerateSegments = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await generateCustomerSegments({ businessProfile: profile });
      if (response.segments.length === 0) {
        throw new Error('AI returned an empty customer segment list.');
      }
      setSegments(response.segments.map((s) => ({ ...s, isSampleData: false })));
      setNote(`AI-ESTIMATED PERSONAS (Not real CRM customer records): ${response.note}`);
      setIsAiGenerated(true);
      onNotify(
        'success',
        'Customer segments updated',
        `Tailored ${response.segments.length} audience groups for ${profile.businessName}.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate customer insights.';
      setError(msg);
      onNotify('error', 'Segmentation failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const q = (localSearch || globalSearch).trim().toLowerCase();
  const filtered = segments.filter((seg) => {
    if (!q) return true;
    return (
      seg.name.toLowerCase().includes(q) ||
      seg.interests.join(' ').toLowerCase().includes(q) ||
      seg.buyingBehaviour.toLowerCase().includes(q) ||
      seg.recommendedPlatform.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Customer Insights</h1>
          <p className="text-sm text-slate-400 mt-1">
            Understand high-potential buyer groups, buying habits, and the best platforms for{' '}
            <span className="text-slate-200 font-medium">{profile.businessName}</span>.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleGenerateSegments()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? 'Analyzing Profile...' : 'Generate AI Segments for My Business'}
        </button>
      </div>

      {/* Explicit Sample / Estimated Data Disclosure */}
      <div className="flex items-start gap-3 rounded-xl bg-[#0F172A] border border-amber-500/30 px-4 py-3.5 text-xs text-slate-300 leading-relaxed">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-300">
            {isAiGenerated ? 'AI-Estimated Audience Segments · Not Real Customer Records' : 'SAMPLE DATA · Demonstration Personas'}
          </span>
          <p className="mt-0.5 text-slate-400">{note}</p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300 flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGenerateSegments()}
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Search bar */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          {loading
            ? `Generating AI audience personas for ${profile.businessName}...`
            : `Showing ${filtered.length} of ${segments.length} customer segments`}
        </p>
        <div className="relative w-full max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by segment, interest, platform..."
            className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[#0F172A] border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-4 animate-pulse"
            >
              <div className="h-3 w-28 bg-slate-800 rounded" />
              <div className="h-5 w-48 bg-slate-800 rounded" />
              <div className="h-3 w-40 bg-slate-800/80 rounded" />
              <div className="space-y-2 pt-2">
                <div className="h-3 w-full bg-slate-800/70 rounded" />
                <div className="h-3 w-5/6 bg-slate-800/70 rounded" />
              </div>
              <div className="space-y-2 pt-2">
                <div className="h-3 w-full bg-slate-800/70 rounded" />
                <div className="h-3 w-3/4 bg-slate-800/70 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-300">No matching customer segments</p>
          <p className="text-xs text-slate-500">Clear your search filter to view all segments.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((seg, idx) => (
            <article
              key={`${seg.name}-${idx}`}
              className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-amber-300/90 font-medium">
                      {seg.isSampleData ? 'Sample Persona' : 'AI Estimate'}
                    </span>
                    <span className="text-slate-400 font-mono tabular-nums">{seg.shareEstimate}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-white">{seg.name}</h2>
                  <p className="text-xs text-teal-300">
                    Recommended: {seg.recommendedPlatform} · Best time: {seg.bestTimeToReach}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-400">Key Interests</p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {seg.interests.join(' · ')}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-400">Buying Behaviour</p>
                  <p className="text-sm text-slate-300 leading-relaxed">{seg.buyingBehaviour}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-purple-300">Suggested Marketing Approach</p>
                  <p className="text-sm text-slate-200 leading-relaxed">{seg.marketingApproach}</p>
                </div>
              </div>

              <div className="pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onStartContentForSegment(seg)}
                  className="text-xs font-medium text-teal-400 hover:text-teal-300 cursor-pointer"
                >
                  Write content for group
                </button>
                <button
                  type="button"
                  onClick={() => onStartCampaignForSegment(seg)}
                  className="text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                >
                  Plan campaign
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
