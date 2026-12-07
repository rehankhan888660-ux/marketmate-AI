import { useState } from 'react';
import {
  ArrowRight,
  Download,
  Info,
  Lightbulb,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { generateAiRecommendations } from '../../lib/apiClient';
import type { AiRecommendationReport, BusinessProfile, Campaign } from '../../types/marketing';

interface RecommendationsViewProps {
  profile: BusinessProfile;
  campaigns: Campaign[];
  report: AiRecommendationReport | null;
  onReportGenerated: (report: AiRecommendationReport) => void;
  onAdoptNextCampaign: (next: AiRecommendationReport['nextCampaign']) => Promise<void>;
  onExportPdf: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function RecommendationsView({
  profile,
  campaigns,
  report,
  onReportGenerated,
  onAdoptNextCampaign,
  onExportPdf,
  onNotify,
}: RecommendationsViewProps) {
  const [loading, setLoading] = useState(false);
  const [adopting, setAdopting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasDemoData = campaigns.some((c) => c.isDemoData);

  const handleAnalyze = async () => {
    setError(null);
    setLoading(true);
    try {
      const generated = await generateAiRecommendations({
        businessProfile: profile,
        campaigns,
      });
      onReportGenerated(generated);
      onNotify('success', 'AI audit complete', 'Generated performance insights and next campaign recommendation.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate AI recommendations.';
      setError(msg);
      onNotify('error', 'Analysis failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAdopt = async () => {
    if (!report) return;
    setAdopting(true);
    try {
      await onAdoptNextCampaign(report.nextCampaign);
    } finally {
      setAdopting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">AI Recommendations</h1>
          <p className="text-sm text-slate-400 mt-1">
            Let Gemini audit your available campaign performance and business profile to highlight wins, gaps, and your highest-leverage next move.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {report && (
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-200 bg-[#0F172A] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export PDF Report
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleAnalyze()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : report ? (
              <RefreshCw className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {loading ? 'Analyzing Performance...' : report ? 'Refresh AI Audit' : 'Run AI Performance Audit'}
          </button>
        </div>
      </div>

      {/* Data Basis Disclosure */}
      <div className="flex items-start gap-3 rounded-xl bg-[#0F172A] border border-slate-800/90 px-4 py-3.5 text-xs text-slate-300 leading-relaxed">
        <Info className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-100">
            Data Input Scope: {campaigns.length} campaign{campaigns.length === 1 ? '' : 's'}
            {hasDemoData ? ' (Includes DEMO DATA)' : campaigns.length > 0 ? ' (User-logged data)' : ' (Profile only — no campaign history)'}
          </span>
          <p className="mt-0.5 text-slate-400">
            {report
              ? report.dataBasisNote
              : 'MARKETMATE AI never invents campaign results when data is missing. Click Run AI Performance Audit to analyze your current workspace.'}
          </p>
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
            onClick={() => void handleAnalyze()}
            className="px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retry Audit
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-14 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-teal-400 animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-200">
            Reviewing campaign metrics, platform CTR, and audience fit for {profile.businessName}...
          </p>
          <p className="text-xs text-slate-500">Powered by Gemini server-side analysis</p>
        </div>
      ) : !report ? (
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-12 text-center space-y-4 max-w-2xl mx-auto">
          <Lightbulb className="w-8 h-8 text-purple-400 mx-auto" />
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-white">Generate Your AI Marketing Audit</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Gemini will evaluate your business profile and saved campaigns to tell you what is performing well, where you are losing clicks or budget, better audience angles, and a ready-to-launch next campaign.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleAnalyze()}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Run AI Performance Audit
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 5 Diagnostic Pillars */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <article className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-teal-300">What Is Performing Well</h2>
              <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                {report.performingWell.map((item, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="text-teal-400 font-mono shrink-0">{i + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-amber-300">What Needs Improvement</h2>
              <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                {report.needsImprovement.map((item, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="text-amber-400 font-mono shrink-0">{i + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-purple-300">Better Target Audiences</h2>
              <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                {report.betterAudiences.map((item, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="text-purple-400 font-mono shrink-0">{i + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-teal-300">Suggested Content Changes</h2>
              <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
                {report.contentChanges.map((item, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="text-teal-400 font-mono shrink-0">{i + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <article className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-purple-300">Budget Optimization Suggestions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-slate-200 leading-relaxed">
              {report.budgetOptimization.map((item, i) => (
                <div key={i} className="flex gap-2.5">
                  <span className="text-purple-400 font-mono shrink-0">{i + 1}.</span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </article>

          {/* Recommended Next Campaign */}
          <section className="rounded-xl bg-gradient-to-br from-[#0F1B38] via-[#0F172A] to-[#1A1338] border border-teal-500/30 p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-teal-300">
                  Recommended Next Campaign · {report.nextCampaign.platform} · Est. Budget ₹
                  {report.nextCampaign.estimatedBudget.toLocaleString('en-IN')} (Estimate)
                </p>
                <h2 className="text-xl font-bold text-white">{report.nextCampaign.title}</h2>
                <p className="text-xs text-slate-400">Objective: {report.nextCampaign.objective}</p>
              </div>

              <button
                type="button"
                disabled={adopting}
                onClick={() => void handleAdopt()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {adopting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Save as Draft Campaign
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">{report.nextCampaign.rationale}</p>

            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <p className="text-xs font-semibold text-slate-400">Execution Steps</p>
              <ul className="space-y-1.5 text-sm text-slate-300">
                {report.nextCampaign.actionSteps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-teal-400 font-mono">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-xs text-slate-500">
              Audit generated at {new Date(report.generatedAt).toLocaleString()}
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
