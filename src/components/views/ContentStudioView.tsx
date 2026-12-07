import React, { useEffect, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { generateMarketingContent, type GeneratedContentPayload } from '../../lib/apiClient';
import type { BusinessProfile, ContentLanguage, GeneratedContent } from '../../types/marketing';

const PLATFORMS = ['Instagram', 'WhatsApp', 'Facebook', 'YouTube Shorts', 'Google Business Profile', 'LinkedIn'];
const LANGUAGES: ContentLanguage[] = ['English', 'Hindi', 'Kannada'];
const TONES = ['Friendly & Local', 'Energetic & Youthful', 'Premium & Polished', 'Festive & Warm', 'Urgent & Action-Driven'];
const OBJECTIVES = [
  'Drive Store Visits & Sales',
  'Promote New Arrival',
  'Generate WhatsApp Inquiries',
  'Build Local Brand Awareness',
  'Clear Seasonal Inventory',
];

interface ContentStudioViewProps {
  profile: BusinessProfile;
  savedContents: GeneratedContent[];
  globalSearch: string;
  prefill?: { targetAudience?: string; platform?: string } | null;
  onClearPrefill?: () => void;
  onSaveContent: (item: Omit<GeneratedContent, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onDeleteContent: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function ContentStudioView({
  profile,
  savedContents,
  globalSearch,
  prefill,
  onClearPrefill,
  onSaveContent,
  onDeleteContent,
  onNotify,
}: ContentStudioViewProps) {
  const [productName, setProductName] = useState(
    profile.products.split(',')[0]?.trim() || 'Featured Casual Wear'
  );
  const [productDescription, setProductDescription] = useState(
    `Quality ${profile.products.toLowerCase()} curated for ${profile.targetAudience.toLowerCase()} in ${profile.location}.`
  );
  const [targetAudience, setTargetAudience] = useState(profile.targetAudience);
  const [platform, setPlatform] = useState(profile.preferredPlatforms[0] || 'Instagram');
  const [language, setLanguage] = useState<ContentLanguage>('English');
  const [tone, setTone] = useState(TONES[0]);
  const [objective, setObjective] = useState(OBJECTIVES[0]);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedCurrent, setSavedCurrent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeneratedContentPayload | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [expandedSavedId, setExpandedSavedId] = useState<string | null>(null);

  const [libraryFilterLang, setLibraryFilterLang] = useState<'All' | ContentLanguage>('All');
  const [librarySearch, setLibrarySearch] = useState('');

  useEffect(() => {
    if (!prefill) return;
    if (prefill.targetAudience) setTargetAudience(prefill.targetAudience);
    if (prefill.platform) {
      const matched = PLATFORMS.find((p) =>
        prefill.platform!.toLowerCase().includes(p.toLowerCase())
      );
      if (matched) setPlatform(matched);
    }
    onClearPrefill?.();
  }, [prefill, onClearPrefill]);

  const runGeneration = async () => {
    if (!productName.trim()) {
      setError('Please enter a product or service name.');
      return;
    }
    setError(null);
    setGenerating(true);
    try {
      const generated = await generateMarketingContent({
        businessProfile: profile,
        productName: productName.trim(),
        productDescription: productDescription.trim(),
        targetAudience: targetAudience.trim() || profile.targetAudience,
        platform,
        language,
        tone,
        objective,
      });
      setResult(generated);
      setSavedCurrent(false);
      onNotify('success', 'Content generated', `Created ${language} marketing kit for ${platform}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate content.';
      setError(msg);
      onNotify('error', 'AI generation failed', msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runGeneration();
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
      onNotify('info', 'Copied to clipboard');
    } catch {
      onNotify('error', 'Copy failed', 'Clipboard access was blocked by the browser.');
    }
  };

  const handleCopyAll = () => {
    if (!result) return;
    const bundle = [
      `HEADLINES:\n${result.headlines.map((h) => `- ${h}`).join('\n')}`,
      `CAPTION (${platform} - ${language}):\n${result.caption}`,
      `PROMOTIONAL CONTENT:\n${result.promotionalContent}`,
      `CALL TO ACTION:\n${result.callToAction}`,
      `HASHTAGS:\n${result.hashtags.join(' ')}`,
      `SHORT PROMO SCRIPT:\n${result.promoScript}`,
    ].join('\n\n');
    void copyText('all', bundle);
  };

  const handleSave = async () => {
    if (!result || savedCurrent) return;
    setSaving(true);
    try {
      await onSaveContent({
        productName: productName.trim(),
        productDescription: productDescription.trim(),
        targetAudience: targetAudience.trim() || profile.targetAudience,
        platform,
        language,
        tone,
        objective,
        caption: result.caption,
        promotionalContent: result.promotionalContent,
        headlines: result.headlines,
        hashtags: result.hashtags,
        callToAction: result.callToAction,
        promoScript: result.promoScript,
      });
      setSavedCurrent(true);
    } finally {
      setSaving(false);
    }
  };

  const combinedSearch = (librarySearch || globalSearch).trim().toLowerCase();
  const filteredSaved = savedContents.filter((item) => {
    if (libraryFilterLang !== 'All' && item.language !== libraryFilterLang) return false;
    if (!combinedSearch) return true;
    return (
      item.productName.toLowerCase().includes(combinedSearch) ||
      item.platform.toLowerCase().includes(combinedSearch) ||
      item.caption.toLowerCase().includes(combinedSearch) ||
      item.hashtags.join(' ').toLowerCase().includes(combinedSearch)
    );
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">AI Content Studio</h1>
        <p className="text-sm text-slate-400 mt-1">
          Generate tailored captions, promotional copy, headlines, hashtags, CTAs, and video scripts for{' '}
          <span className="text-slate-200 font-medium">{profile.businessName}</span> in English, Hindi, or Kannada.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <label htmlFor="cs-product" className="block text-sm font-medium text-slate-200">
              Product or Service Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="cs-product"
              type="text"
              maxLength={120}
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g., Slim-Fit Stretch Jeans & Checked Shirts"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cs-desc" className="block text-sm font-medium text-slate-200">
              Product Description
            </label>
            <textarea
              id="cs-desc"
              rows={3}
              maxLength={600}
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              placeholder="Key features, price point, materials, or special angle..."
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cs-audience" className="block text-sm font-medium text-slate-200">
              Target Audience
            </label>
            <input
              id="cs-audience"
              type="text"
              maxLength={200}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., College students and young adults in Bidar"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="cs-platform" className="block text-sm font-medium text-slate-200">
                Social Media Platform
              </label>
              <select
                id="cs-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="cs-tone" className="block text-sm font-medium text-slate-200">
                Content Tone
              </label>
              <select
                id="cs-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-200">Language</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#080E1E] border border-slate-800 rounded-lg">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    language === lang
                      ? 'bg-teal-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cs-objective" className="block text-sm font-medium text-slate-200">
              Campaign Objective
            </label>
            <select
              id="cs-objective"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
            >
              {OBJECTIVES.map((obj) => (
                <option key={obj} value={obj}>
                  {obj}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3.5 py-3 text-xs text-rose-300 flex items-center justify-between gap-3"
            >
              <span className="leading-relaxed">{error}</span>
              <button
                type="button"
                disabled={generating}
                onClick={() => void runGeneration()}
                className="px-2.5 py-1 text-xs font-semibold rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={generating}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {generating ? 'Generating...' : 'Generate Content'}
            </button>
            {result && (
              <button
                type="button"
                disabled={generating}
                onClick={() => void runGeneration()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Regenerate
              </button>
            )}
          </div>
        </form>

        {/* Right Output Panel */}
        <div className="xl:col-span-7 bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
            <div>
              <h2 className="text-base font-semibold text-white">Generated Marketing Kit</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {platform} · {language} · {tone}
              </p>
            </div>
            {result && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'all' ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'all' ? 'Copied All' : 'Copy'}
                </button>
                <button
                  type="button"
                  disabled={saving || savedCurrent}
                  onClick={() => void handleSave()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-purple-500 hover:bg-purple-400 disabled:opacity-70 text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : savedCurrent ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <BookmarkPlus className="w-3.5 h-3.5" />
                  )}
                  {savedCurrent ? 'Saved' : 'Save Content'}
                </button>
              </div>
            )}
          </div>

          {generating ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-7 h-7 text-teal-400 animate-spin" />
              <p className="text-sm font-medium text-slate-200">
                Crafting {language} marketing assets for {profile.businessName}...
              </p>
              <p className="text-xs text-slate-500">Powered by Gemini server-side AI</p>
            </div>
          ) : !result ? (
            <div className="py-16 text-center space-y-3 max-w-md mx-auto">
              <Sparkles className="w-8 h-8 text-slate-600 mx-auto" />
              <h3 className="text-base font-semibold text-slate-200">Ready to write your next post</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Choose your product, platform, and language (English, Hindi, or Kannada), then click{' '}
                <span className="text-teal-300 font-medium">Generate Content</span> to produce captions, headlines, hashtags, CTAs, and a Reel script.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Headlines */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-teal-300">Catchy Headlines</h3>
                  <button
                    type="button"
                    onClick={() => void copyText('headlines', result.headlines.join('\n'))}
                    className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'headlines' ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <ul className="space-y-1.5 text-sm text-slate-100">
                  {result.headlines.map((headline, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="text-slate-500 font-mono mr-2">{idx + 1}.</span>
                      {headline}
                    </li>
                  ))}
                </ul>
              </div>

              <hr className="border-slate-800/80" />

              {/* Social Caption */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-teal-300">Social Media Caption</h3>
                  <button
                    type="button"
                    onClick={() => void copyText('caption', result.caption)}
                    className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'caption' ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <p className="text-sm text-slate-200 whitespace-pre-line leading-relaxed">
                  {result.caption}
                </p>
              </div>

              <hr className="border-slate-800/80" />

              {/* Promotional Content */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-teal-300">Promotional Content</h3>
                  <button
                    type="button"
                    onClick={() => void copyText('promo', result.promotionalContent)}
                    className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'promo' ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <p className="text-sm text-slate-200 whitespace-pre-line leading-relaxed">
                  {result.promotionalContent}
                </p>
              </div>

              <hr className="border-slate-800/80" />

              {/* Call to Action & Hashtags */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-purple-300">Call-to-Action</h3>
                    <button
                      type="button"
                      onClick={() => void copyText('cta', result.callToAction)}
                      className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'cta' ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </div>
                  <p className="text-sm font-medium text-white leading-relaxed">{result.callToAction}</p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-purple-300">Hashtag Suggestions</h3>
                    <button
                      type="button"
                      onClick={() => void copyText('hashtags', result.hashtags.join(' '))}
                      className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'hashtags' ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                      Copy
                    </button>
                  </div>
                  <p className="text-sm text-teal-200/90 leading-relaxed break-words">
                    {result.hashtags.join(' ')}
                  </p>
                </div>
              </div>

              <hr className="border-slate-800/80" />

              {/* Promo Script */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-teal-300">Short Promotional Script (Reel / Video)</h3>
                  <button
                    type="button"
                    onClick={() => void copyText('script', result.promoScript)}
                    className="text-xs text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'script' ? <Check className="w-3 h-3 text-teal-400" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <p className="text-sm text-slate-200 whitespace-pre-line leading-relaxed">
                  {result.promoScript}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Content Library */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">Saved Content Library</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {savedContents.length} saved marketing {savedContents.length === 1 ? 'kit' : 'kits'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Filter saved content..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#0F172A] border border-slate-800 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-400"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#0F172A] border border-slate-800 rounded-lg">
              {(['All', 'English', 'Hindi', 'Kannada'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLibraryFilterLang(lang)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    libraryFilterLang === lang
                      ? 'bg-slate-800 text-teal-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredSaved.length === 0 ? (
          <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-300">No saved content matches your filter</p>
            <p className="text-xs text-slate-500">
              Generate a marketing kit above and click Save Content to store it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredSaved.map((item) => (
              <article
                key={item.id}
                className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-white truncate">{item.productName}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {item.platform} · {item.language} · {item.tone}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(
                            item.id,
                            `${item.caption}\n\n${item.callToAction}\n\n${item.hashtags.join(' ')}`
                          )
                        }
                        aria-label={`Copy ${item.productName} caption`}
                        className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        {copiedKey === item.id ? (
                          <Check className="w-4 h-4 text-teal-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteContent(item.id)}
                        aria-label={`Delete ${item.productName}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p
                    className={`text-sm text-slate-300 leading-relaxed whitespace-pre-line ${
                      expandedSavedId === item.id ? '' : 'line-clamp-4'
                    }`}
                  >
                    {item.caption}
                  </p>
                  <p className="text-xs text-teal-300/80 break-words">{item.hashtags.join(' ')}</p>

                  {expandedSavedId === item.id && (
                    <div className="pt-3 mt-3 border-t border-slate-800/80 space-y-3 text-xs">
                      {item.headlines.length > 0 && (
                        <div>
                          <p className="font-semibold text-teal-300 mb-1">Headlines</p>
                          <ul className="space-y-1 text-slate-300">
                            {item.headlines.map((h, i) => (
                              <li key={i}>• {h}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-teal-300 mb-1">Promotional Content</p>
                        <p className="text-slate-300 whitespace-pre-line leading-relaxed">
                          {item.promotionalContent}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-purple-300 mb-1">Short Promotional Script</p>
                        <p className="text-slate-300 whitespace-pre-line leading-relaxed">
                          {item.promoScript}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSavedId(expandedSavedId === item.id ? null : item.id)
                    }
                    className="inline-flex items-center gap-1 text-teal-400 hover:text-teal-300 font-medium cursor-pointer"
                  >
                    {expandedSavedId === item.id ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" />
                        Hide full kit
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" />
                        View full kit
                      </>
                    )}
                  </button>
                  <span className="shrink-0 font-mono tabular-nums">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
