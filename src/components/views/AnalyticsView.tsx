import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Edit3, Info, Loader2, Lock, Save, X } from 'lucide-react';
import { DEMO_MONTHLY_SERIES, DEMO_WEEKLY_SERIES } from '../../data/demoData';
import type { Campaign, CampaignStatus } from '../../types/marketing';

interface AnalyticsViewProps {
  campaigns: Campaign[];
  globalSearch: string;
  onUpdateMetrics: (
    campaign: Campaign,
    metrics: {
      reach: number;
      engagement: number;
      clicks: number;
      conversions: number;
      spend: number;
      status: CampaignStatus;
      isDemoData: boolean;
    }
  ) => Promise<void>;
  onExportCsv: () => void;
  onExportPdf: () => void;
}

export function AnalyticsView({
  campaigns,
  globalSearch,
  onUpdateMetrics,
  onExportCsv,
  onExportPdf,
}: AnalyticsViewProps) {
  const [chartPeriod, setChartPeriod] = useState<'weekly' | 'monthly'>('weekly');
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [reach, setReach] = useState('0');
  const [engagement, setEngagement] = useState('0');
  const [clicks, setClicks] = useState('0');
  const [conversions, setConversions] = useState('0');
  const [spend, setSpend] = useState('0');
  const [status, setStatus] = useState<CampaignStatus>('Active');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totals = useMemo(() => {
    return campaigns.reduce(
      (acc, c) => ({
        reach: acc.reach + c.reach,
        engagement: acc.engagement + c.engagement,
        clicks: acc.clicks + c.clicks,
        conversions: acc.conversions + c.conversions,
        spend: acc.spend + c.spend,
      }),
      { reach: 0, engagement: 0, clicks: 0, conversions: 0, spend: 0 }
    );
  }, [campaigns]);

  const ctr = totals.reach > 0 ? (totals.clicks / totals.reach) * 100 : 0;
  const cvr = totals.clicks > 0 ? (totals.conversions / totals.clicks) * 100 : 0;
  const hasDemoCampaigns = campaigns.some((c) => c.isDemoData);

  const campaignComparisonData = useMemo(
    () =>
      campaigns.map((c) => ({
        name: c.name.length > 20 ? `${c.name.slice(0, 18)}…` : c.name,
        reach: c.reach,
        engagement: c.engagement,
        clicks: c.clicks,
        conversions: c.conversions,
      })),
    [campaigns]
  );

  const platformPerformanceData = useMemo(() => {
    const map = new Map<
      string,
      { platform: string; reach: number; engagement: number; clicks: number; conversions: number; spend: number }
    >();
    for (const c of campaigns) {
      const key = c.platform || 'Other';
      const current = map.get(key) ?? {
        platform: key,
        reach: 0,
        engagement: 0,
        clicks: 0,
        conversions: 0,
        spend: 0,
      };
      current.reach += c.reach;
      current.engagement += c.engagement;
      current.clicks += c.clicks;
      current.conversions += c.conversions;
      current.spend += c.spend;
      map.set(key, current);
    }
    return Array.from(map.values());
  }, [campaigns]);

  const openEditor = (camp: Campaign) => {
    if (camp.status === 'Completed') return;
    setEditingCampaign(camp);
    setReach(String(camp.reach));
    setEngagement(String(camp.engagement));
    setClicks(String(camp.clicks));
    setConversions(String(camp.conversions));
    setSpend(String(camp.spend));
    setStatus(camp.status);
    setError(null);
  };

  const handleSaveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCampaign) return;
    const nums = [reach, engagement, clicks, conversions, spend].map(Number);
    if (nums.some((n) => !Number.isFinite(n) || n < 0)) {
      setError('All metrics must be valid non-negative numbers.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onUpdateMetrics(editingCampaign, {
        reach: nums[0],
        engagement: nums[1],
        clicks: nums[2],
        conversions: nums[3],
        spend: nums[4],
        status,
        isDemoData: false,
      });
      setEditingCampaign(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update campaign results.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Marketing Analytics</h1>
          <p className="text-sm text-slate-400 mt-1">
            Monitor campaign reach, engagement, CTR, conversion rates, and estimated spend. Log real campaign numbers anytime.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#0F172A] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-teal-500 hover:bg-teal-400 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Explicit Demo Data Disclosure */}
      <div className="flex items-start gap-3 rounded-xl bg-[#0F172A] border border-amber-500/30 px-4 py-3.5 text-xs text-slate-300 leading-relaxed">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-300">
            DEMO DATA NOTICE
          </span>
          <p className="mt-0.5 text-slate-400">
            Weekly and monthly trend curves display simulated DEMO DATA for visualization.{' '}
            {hasDemoCampaigns
              ? 'Campaigns marked DEMO DATA contain demonstration metrics for Rehan Fashion Store. Click "Update Results" on any campaign row to replace demo figures with your real store results.'
              : 'All campaign table figures below reflect your user-logged results.'}
          </p>
        </div>
      </div>

      {/* 6 Primary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Total Campaigns</p>
          <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1.5">
            {campaigns.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {campaigns.filter((c) => c.status === 'Active').length} active
          </p>
        </div>

        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Total Reach</p>
          <p className="text-2xl font-bold text-teal-300 font-mono tabular-nums mt-1.5">
            {totals.reach.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1">{hasDemoCampaigns ? 'DEMO DATA' : 'Logged'}</p>
        </div>

        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Engagement</p>
          <p className="text-2xl font-bold text-purple-300 font-mono tabular-nums mt-1.5">
            {totals.engagement.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1">Likes, shares, replies</p>
        </div>

        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Click-Through Rate</p>
          <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1.5">
            {ctr.toFixed(2)}%
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {totals.clicks.toLocaleString('en-IN')} clicks
          </p>
        </div>

        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Conversion Rate</p>
          <p className="text-2xl font-bold text-teal-300 font-mono tabular-nums mt-1.5">
            {cvr.toFixed(2)}%
          </p>
          <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
            {totals.conversions.toLocaleString('en-IN')} conversions
          </p>
        </div>

        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-4">
          <p className="text-xs text-slate-400">Est. Campaign Spend</p>
          <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1.5">
            ₹{totals.spend.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {totals.conversions > 0
              ? `₹${Math.round(totals.spend / totals.conversions)} / conv.`
              : 'No conversions yet'}
          </p>
        </div>
      </section>

      {/* Weekly / Monthly Performance Chart */}
      <section className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              {chartPeriod === 'weekly' ? 'Weekly Performance Trend' : 'Monthly Performance Trend'}
            </h2>
            <p className="text-xs text-amber-300/90 mt-0.5">
              DEMO DATA · Simulated {chartPeriod} reach and engagement trend
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#080E1E] border border-slate-800 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setChartPeriod('weekly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                chartPeriod === 'weekly' ? 'bg-teal-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setChartPeriod('monthly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                chartPeriod === 'monthly' ? 'bg-teal-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartPeriod === 'weekly' ? (
              <AreaChart data={DEMO_WEEKLY_SERIES} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="reachFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="engFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A78BFA" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#A78BFA" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="period" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1226',
                    borderColor: '#334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="reach" name="Reach (Demo)" stroke="#14B8A6" fill="url(#reachFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="engagement" name="Engagement (Demo)" stroke="#A78BFA" fill="url(#engFill)" strokeWidth={2} />
              </AreaChart>
            ) : (
              <BarChart data={DEMO_MONTHLY_SERIES} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="period" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1226',
                    borderColor: '#334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="reach" name="Reach (Demo)" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="spend" name="Spend INR (Demo)" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Campaign Comparison & Platform Performance */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">Campaign Comparison</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Reach & engagement across saved campaigns {hasDemoCampaigns ? '(includes DEMO DATA)' : ''}
            </p>
          </div>

          {campaignComparisonData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              Add campaigns in Campaign Planner to compare performance.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={campaignComparisonData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1226',
                      borderColor: '#334155',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="reach" name="Reach" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="engagement" name="Engagement" fill="#A78BFA" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-white">Platform Performance</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Aggregated clicks & conversions by channel {hasDemoCampaigns ? '(includes DEMO DATA)' : ''}
            </p>
          </div>

          {platformPerformanceData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500">
              No platform performance data available yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformPerformanceData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="platform" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B1226',
                      borderColor: '#334155',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="clicks" name="Clicks" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="conversions" name="Conversions" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Campaign Results Table */}
      <section className="bg-[#0F172A] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">Campaign Results Table</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Update reach, engagement, clicks, conversions, and spend to track real store performance.
            </p>
          </div>
        </div>

        {(() => {
          const q = globalSearch.trim().toLowerCase();
          const tableCampaigns = q
            ? campaigns.filter(
                (c) =>
                  c.name.toLowerCase().includes(q) ||
                  c.platform.toLowerCase().includes(q) ||
                  c.status.toLowerCase().includes(q)
              )
            : campaigns;

          if (tableCampaigns.length === 0) {
            return (
              <div className="p-10 text-center text-sm text-slate-400">
                {campaigns.length === 0
                  ? 'No campaigns found. Create a campaign in Campaign Planner first.'
                  : 'No campaigns match your current search filter.'}
              </div>
            );
          }

          return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400 bg-[#0B1226]">
                  <th className="py-3 px-4 font-medium">Campaign</th>
                  <th className="py-3 px-4 font-medium">Platform</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Reach</th>
                  <th className="py-3 px-4 font-medium text-right">Engagement</th>
                  <th className="py-3 px-4 font-medium text-right">CTR</th>
                  <th className="py-3 px-4 font-medium text-right">CVR</th>
                  <th className="py-3 px-4 font-medium text-right">Spend (₹)</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {tableCampaigns.map((c) => {
                  const rowCtr = c.reach > 0 ? ((c.clicks / c.reach) * 100).toFixed(2) : '0.00';
                  const rowCvr = c.clicks > 0 ? ((c.conversions / c.clicks) * 100).toFixed(2) : '0.00';
                  const locked = c.status === 'Completed';
                  return (
                    <tr key={c.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-slate-100">{c.name}</p>
                        <p className="text-xs text-slate-500">
                          {c.isDemoData ? 'DEMO DATA' : 'User logged'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 text-xs">{c.platform}</td>
                      <td className="py-3.5 px-4 text-xs">
                        <span
                          className={
                            c.status === 'Active'
                              ? 'text-teal-300 font-medium'
                              : c.status === 'Paused'
                                ? 'text-amber-300 font-medium'
                                : c.status === 'Completed'
                                  ? 'text-purple-300 font-medium'
                                  : 'text-slate-400'
                          }
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                        {c.reach.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                        {c.engagement.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300">
                        {rowCtr}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-teal-300">
                        {rowCvr}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-200">
                        ₹{c.spend.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => openEditor(c)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {locked ? <Lock className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                          {locked ? 'Locked' : 'Update Results'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          );
        })()}
      </section>

      {/* Update Results Modal */}
      {editingCampaign && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveMetrics}
            className="w-full max-w-lg bg-[#0F172A] border border-slate-800 rounded-xl p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">Update Campaign Results</h3>
                <p className="text-xs text-slate-400 mt-0.5">{editingCampaign.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                aria-label="Close results editor"
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="m-reach" className="block text-xs font-medium text-slate-300">
                  Reach (People Reached)
                </label>
                <input
                  id="m-reach"
                  type="number"
                  min={0}
                  required
                  value={reach}
                  onChange={(e) => setReach(e.target.value)}
                  className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="m-eng" className="block text-xs font-medium text-slate-300">
                  Engagement
                </label>
                <input
                  id="m-eng"
                  type="number"
                  min={0}
                  required
                  value={engagement}
                  onChange={(e) => setEngagement(e.target.value)}
                  className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="m-clicks" className="block text-xs font-medium text-slate-300">
                  Clicks / Inquiries
                </label>
                <input
                  id="m-clicks"
                  type="number"
                  min={0}
                  required
                  value={clicks}
                  onChange={(e) => setClicks(e.target.value)}
                  className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="m-conv" className="block text-xs font-medium text-slate-300">
                  Conversions (Orders / Visits)
                </label>
                <input
                  id="m-conv"
                  type="number"
                  min={0}
                  required
                  value={conversions}
                  onChange={(e) => setConversions(e.target.value)}
                  className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="m-spend" className="block text-xs font-medium text-slate-300">
                  Actual Spend (INR ₹)
                </label>
                <input
                  id="m-spend"
                  type="number"
                  min={0}
                  required
                  value={spend}
                  onChange={(e) => setSpend(e.target.value)}
                  className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="m-status" className="block text-xs font-medium text-slate-300">
                  Campaign Status
                </label>
                <select
                  id="m-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CampaignStatus)}
                  className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-400"
                >
                  <option value="Draft">Draft</option>
                  <option value="Active">Active</option>
                  <option value="Paused">Paused</option>
                  <option value="Completed">Completed (locks campaign)</option>
                </select>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Saving these numbers marks this campaign as user-logged data (removes the DEMO DATA label).
            </p>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors cursor-pointer"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Results
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
