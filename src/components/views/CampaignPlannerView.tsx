import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  Loader2,
  Lock,
  Megaphone,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { generateCampaignPlan } from '../../lib/apiClient';
import type { BusinessProfile, Campaign, CampaignStatus } from '../../types/marketing';

const PLATFORMS = ['Instagram', 'WhatsApp', 'Instagram & WhatsApp', 'Instagram & Facebook', 'YouTube Shorts', 'Google Business Profile'];
const OBJECTIVES = [
  'Increase Store Footfall',
  'Boost Online & WhatsApp Orders',
  'Launch New Collection',
  'Drive Repeat Purchases',
  'Festival & Seasonal Sales',
];
const STATUSES: CampaignStatus[] = ['Draft', 'Active', 'Paused', 'Completed'];

interface CampaignPlannerViewProps {
  profile: BusinessProfile;
  campaigns: Campaign[];
  globalSearch: string;
  prefill?: { targetAudience?: string; platform?: string } | null;
  onClearPrefill?: () => void;
  onCreateCampaign: (
    campaign: Omit<Campaign, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateCampaign: (campaign: Campaign) => Promise<void>;
  onDeleteCampaign: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function CampaignPlannerView({
  profile,
  campaigns,
  globalSearch,
  prefill,
  onClearPrefill,
  onCreateCampaign,
  onUpdateCampaign,
  onDeleteCampaign,
  onNotify,
}: CampaignPlannerViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [product, setProduct] = useState(profile.products.split(',')[0]?.trim() || '');
  const [targetAudience, setTargetAudience] = useState(profile.targetAudience);
  const [objective, setObjective] = useState(OBJECTIVES[0]);
  const [budget, setBudget] = useState('5000');
  const [duration, setDuration] = useState('14 days');
  const [platform, setPlatform] = useState(profile.preferredPlatforms.join(' & ') || 'Instagram & WhatsApp');
  const [status, setStatus] = useState<CampaignStatus>('Draft');

  // AI Plan Fields
  const [strategy, setStrategy] = useState('');
  const [description, setDescription] = useState('');
  const [suggestedContent, setSuggestedContent] = useState('');
  const [recommendedPlatform, setRecommendedPlatform] = useState('');
  const [schedule, setSchedule] = useState('');
  const [budgetAllocation, setBudgetAllocation] = useState('');
  const [successMetricsText, setSuccessMetricsText] = useState('');

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'All' | CampaignStatus>('All');
  const [localSearch, setLocalSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(campaigns[0]?.id ?? null);

  useEffect(() => {
    if (!prefill) return;
    if (prefill.targetAudience) setTargetAudience(prefill.targetAudience);
    if (prefill.platform) setPlatform(prefill.platform);
    onClearPrefill?.();
  }, [prefill, onClearPrefill]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setProduct(profile.products.split(',')[0]?.trim() || '');
    setTargetAudience(profile.targetAudience);
    setObjective(OBJECTIVES[0]);
    setBudget('5000');
    setDuration('14 days');
    setPlatform(profile.preferredPlatforms.join(' & ') || 'Instagram & WhatsApp');
    setStatus('Draft');
    setStrategy('');
    setDescription('');
    setSuggestedContent('');
    setRecommendedPlatform('');
    setSchedule('');
    setBudgetAllocation('');
    setSuccessMetricsText('');
    setError(null);
  };

  const loadForEdit = (camp: Campaign) => {
    if (camp.status === 'Completed') {
      onNotify('info', 'Completed campaign is locked', 'Completed campaigns cannot be edited once finalized.');
      return;
    }
    setEditingId(camp.id);
    setName(camp.name);
    setProduct(camp.product);
    setTargetAudience(camp.targetAudience);
    setObjective(camp.objective);
    setBudget(String(camp.budget));
    setDuration(camp.duration);
    setPlatform(camp.platform);
    setStatus(camp.status);
    setStrategy(camp.strategy);
    setDescription(camp.description);
    setSuggestedContent(camp.suggestedContent);
    setRecommendedPlatform(camp.recommendedPlatform);
    setSchedule(camp.schedule);
    setBudgetAllocation(camp.budgetAllocation);
    setSuccessMetricsText(camp.successMetrics.join('\n'));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGeneratePlan = async () => {
    if (!name.trim() || !product.trim()) {
      setError('Enter Campaign Name and Product before generating an AI strategy.');
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      const plan = await generateCampaignPlan({
        businessProfile: profile,
        name: name.trim(),
        product: product.trim(),
        targetAudience: targetAudience.trim() || profile.targetAudience,
        objective,
        budget: Number(budget) || 0,
        duration: duration.trim() || '14 days',
        platform,
      });
      setStrategy(plan.strategy);
      setDescription(plan.description);
      setSuggestedContent(plan.suggestedContent);
      setRecommendedPlatform(plan.recommendedPlatform);
      setSchedule(plan.schedule);
      setBudgetAllocation(plan.budgetAllocation);
      setSuccessMetricsText(plan.successMetrics.join('\n'));
      onNotify('success', 'AI campaign strategy ready', 'Review or tweak the generated plan, then save.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate campaign plan.';
      setError(msg);
      onNotify('error', 'Plan generation failed', msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !product.trim()) {
      setError('Campaign name and product are required.');
      return;
    }
    const parsedBudget = Number(budget);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      setError('Budget must be a valid non-negative number.');
      return;
    }

    const metricsList = successMetricsText
      .split('\n')
      .map((line) => line.replace(/^[-•*\d.]+\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 12);

    setSaving(true);
    try {
      if (editingId) {
        const existing = campaigns.find((c) => c.id === editingId);
        if (!existing) throw new Error('Campaign no longer exists.');
        await onUpdateCampaign({
          ...existing,
          name: name.trim(),
          product: product.trim(),
          targetAudience: targetAudience.trim() || profile.targetAudience,
          objective,
          budget: parsedBudget,
          duration: duration.trim() || '14 days',
          platform,
          status,
          strategy: strategy.trim(),
          description: description.trim(),
          suggestedContent: suggestedContent.trim(),
          recommendedPlatform: recommendedPlatform.trim() || platform,
          schedule: schedule.trim(),
          budgetAllocation: budgetAllocation.trim(),
          successMetrics: metricsList,
          isDemoData: false,
        });
        resetForm();
      } else {
        await onCreateCampaign({
          name: name.trim(),
          product: product.trim(),
          targetAudience: targetAudience.trim() || profile.targetAudience,
          objective,
          budget: parsedBudget,
          duration: duration.trim() || '14 days',
          platform,
          status,
          strategy: strategy.trim(),
          description: description.trim(),
          suggestedContent: suggestedContent.trim(),
          recommendedPlatform: recommendedPlatform.trim() || platform,
          schedule: schedule.trim(),
          budgetAllocation: budgetAllocation.trim(),
          successMetrics: metricsList,
          reach: 0,
          engagement: 0,
          clicks: 0,
          conversions: 0,
          spend: 0,
          isDemoData: false,
        });
        resetForm();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save campaign.');
    } finally {
      setSaving(false);
    }
  };

  const q = (localSearch || globalSearch).trim().toLowerCase();
  const filteredCampaigns = campaigns.filter((c) => {
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.product.toLowerCase().includes(q) ||
      c.platform.toLowerCase().includes(q) ||
      c.objective.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Campaign Planner</h1>
          <p className="text-sm text-slate-400 mt-1">
            Plan marketing campaigns with Gemini-generated strategies, schedules, INR budget splits, and KPIs.
          </p>
        </div>
        {editingId && (
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Cancel Editing
          </button>
        )}
      </div>

      {/* Campaign Builder Form */}
      <form
        onSubmit={handleSave}
        className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <h2 className="text-base font-semibold text-white">
            {editingId ? 'Edit Campaign Plan' : 'Create New Campaign'}
          </h2>
          <button
            type="button"
            disabled={generating}
            onClick={() => void handleGeneratePlan()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-gradient-to-r from-teal-500 to-purple-500 hover:from-teal-400 hover:to-purple-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {generating ? 'Generating Strategy...' : 'Generate AI Campaign Plan'}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300 flex items-center justify-between gap-3"
          >
            <span>{error}</span>
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGeneratePlan()}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry AI Plan
            </button>
          </div>
        )}

        {generating && (
          <div
            aria-live="polite"
            className="rounded-lg bg-teal-500/10 border border-teal-500/30 px-4 py-3 text-xs text-teal-200 flex items-center gap-2.5"
          >
            <Loader2 className="w-4 h-4 animate-spin text-teal-400 shrink-0" />
            <span>
              Generating strategy, content ideas, schedule, INR budget split, and KPIs with Gemini...
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="cp-name" className="block text-sm font-medium text-slate-200">
              Campaign Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="cp-name"
              type="text"
              maxLength={140}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Ugadi Festive Casual Wear Sale"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="cp-product" className="block text-sm font-medium text-slate-200">
              Featured Product / Service <span className="text-rose-400">*</span>
            </label>
            <input
              id="cp-product"
              type="text"
              maxLength={140}
              required
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              placeholder="e.g., Festive Cotton Shirts & Denim Combos"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="cp-audience" className="block text-sm font-medium text-slate-200">
              Target Audience
            </label>
            <input
              id="cp-audience"
              type="text"
              maxLength={240}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., Students and families in Bidar"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-objective" className="block text-sm font-medium text-slate-200">
              Marketing Objective
            </label>
            <select
              id="cp-objective"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
            >
              {!OBJECTIVES.includes(objective) && objective.trim() && (
                <option value={objective}>{objective}</option>
              )}
              {OBJECTIVES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-platform" className="block text-sm font-medium text-slate-200">
              Primary Platform
            </label>
            <select
              id="cp-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
            >
              {!PLATFORMS.includes(platform) && platform.trim() && (
                <option value={platform}>{platform}</option>
              )}
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-budget" className="block text-sm font-medium text-slate-200">
              Budget (INR ₹)
            </label>
            <input
              id="cp-budget"
              type="number"
              min={0}
              max={100000000}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-duration" className="block text-sm font-medium text-slate-200">
              Duration
            </label>
            <input
              id="cp-duration"
              type="text"
              maxLength={80}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g., 14 days"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-status" className="block text-sm font-medium text-slate-200">
              Status
            </label>
            <select
              id="cp-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as CampaignStatus)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-rec-platform" className="block text-sm font-medium text-slate-200">
              Recommended Platform Mix
            </label>
            <input
              id="cp-rec-platform"
              type="text"
              maxLength={120}
              value={recommendedPlatform}
              onChange={(e) => setRecommendedPlatform(e.target.value)}
              placeholder="Populated by AI or enter custom"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>

        {/* AI-Populated Strategy Blueprint */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
          <div className="space-y-1.5">
            <label htmlFor="cp-strategy" className="block text-xs font-semibold text-teal-300">
              Campaign Strategy
            </label>
            <textarea
              id="cp-strategy"
              rows={3}
              maxLength={3000}
              value={strategy}
              onChange={(e) => setStrategy(e.target.value)}
              placeholder="Click 'Generate AI Campaign Plan' or write your execution strategy..."
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-desc" className="block text-xs font-semibold text-teal-300">
              Campaign Description
            </label>
            <textarea
              id="cp-desc"
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise summary of the campaign theme and offer..."
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-content" className="block text-xs font-semibold text-purple-300">
              Suggested Content
            </label>
            <textarea
              id="cp-content"
              rows={3}
              maxLength={2500}
              value={suggestedContent}
              onChange={(e) => setSuggestedContent(e.target.value)}
              placeholder="Post formats, Reels, Stories, WhatsApp broadcasts..."
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-schedule" className="block text-xs font-semibold text-purple-300">
              Suggested Schedule
            </label>
            <textarea
              id="cp-schedule"
              rows={3}
              maxLength={1500}
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              placeholder="Weekly posting cadence and key dates..."
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-allocation" className="block text-xs font-semibold text-teal-300">
              Budget Allocation
            </label>
            <textarea
              id="cp-allocation"
              rows={3}
              maxLength={1500}
              value={budgetAllocation}
              onChange={(e) => setBudgetAllocation(e.target.value)}
              placeholder="INR breakdown across ads, creatives, and promotional vouchers..."
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cp-metrics" className="block text-xs font-semibold text-teal-300">
              Success Metrics (one per line)
            </label>
            <textarea
              id="cp-metrics"
              rows={3}
              value={successMetricsText}
              onChange={(e) => setSuccessMetricsText(e.target.value)}
              placeholder="e.g., Reach 10,000 local users&#10;Generate 80 WhatsApp inquiries"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800/80">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : editingId ? (
              <Save className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {saving ? 'Saving...' : editingId ? 'Update Campaign' : 'Save Campaign'}
          </button>
        </div>
      </form>

      {/* Campaign History List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Campaign History</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {campaigns.length} saved {campaigns.length === 1 ? 'campaign' : 'campaigns'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search campaigns..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#0F172A] border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#0F172A] border border-slate-800 rounded-lg">
              {(['All', 'Active', 'Draft', 'Paused', 'Completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === st ? 'bg-slate-800 text-teal-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredCampaigns.length === 0 ? (
          <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-10 text-center space-y-2">
            <Megaphone className="w-7 h-7 text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-300">No campaigns found</p>
            <p className="text-xs text-slate-500">
              Create your first campaign above and use Gemini to generate a complete strategy.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredCampaigns.map((camp) => {
              const expanded = expandedId === camp.id;
              const isLocked = camp.status === 'Completed';
              return (
                <article
                  key={camp.id}
                  className="bg-[#0F172A] border border-slate-800/90 rounded-xl overflow-hidden"
                >
                  <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span
                          className={
                            camp.status === 'Active'
                              ? 'text-teal-300 font-medium'
                              : camp.status === 'Paused'
                                ? 'text-amber-300 font-medium'
                                : camp.status === 'Completed'
                                  ? 'text-purple-300 font-medium'
                                  : 'text-slate-300 font-medium'
                          }
                        >
                          {camp.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{camp.platform}</span>
                        <span aria-hidden="true">·</span>
                        <span>{camp.duration}</span>
                        {camp.isDemoData && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-300">DEMO DATA</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-white truncate">{camp.name}</h3>
                      <p className="text-xs text-slate-400 truncate">
                        Product: {camp.product} · Objective: {camp.objective}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 shrink-0">
                      <div className="text-left md:text-right font-mono tabular-nums">
                        <p className="text-sm font-semibold text-white">
                          ₹{camp.budget.toLocaleString('en-IN')}
                        </p>
                        <p className="text-xs text-slate-400">
                          {camp.reach.toLocaleString('en-IN')} reach · {camp.conversions} conv.
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : camp.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          {expanded ? 'Hide Plan' : 'View Plan'}
                        </button>
                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() => loadForEdit(camp)}
                          title={isLocked ? 'Completed campaigns are locked' : 'Edit campaign'}
                          className="p-2 rounded-lg text-slate-400 hover:text-teal-300 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          {isLocked ? <Lock className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCampaign(camp.id)}
                          aria-label={`Delete ${camp.name}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {expanded && (
                    <div className="px-5 pb-5 pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-teal-300">Campaign Strategy</p>
                        <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                          {camp.strategy || 'No strategy recorded yet.'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-teal-300">Description</p>
                        <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                          {camp.description || 'No description recorded.'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-purple-300">Suggested Content</p>
                        <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                          {camp.suggestedContent || 'Not specified.'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-purple-300">Schedule & Recommended Platform</p>
                        <p className="text-slate-200 font-medium">{camp.recommendedPlatform || camp.platform}</p>
                        <p className="text-slate-300 leading-relaxed whitespace-pre-line mt-1">
                          {camp.schedule || 'Not specified.'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-teal-300">Budget Allocation</p>
                        <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                          {camp.budgetAllocation || 'Not specified.'}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-teal-300">Success Metrics</p>
                        {camp.successMetrics.length > 0 ? (
                          <ul className="space-y-1 text-slate-300">
                            {camp.successMetrics.map((m, i) => (
                              <li key={i}>• {m}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-slate-500">No metrics added yet.</p>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
