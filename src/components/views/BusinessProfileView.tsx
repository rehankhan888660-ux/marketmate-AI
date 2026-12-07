import React, { useEffect, useState } from 'react';
import { Check, Loader2, RotateCcw, Save } from 'lucide-react';
import type { BusinessProfile, StorageMode } from '../../types/marketing';
import { DEMO_BUSINESS_PROFILE } from '../../data/demoData';

const CATEGORY_OPTIONS = [
  'Clothing and Fashion',
  'Cafe & Bakery',
  'Restaurant & Food Delivery',
  'Salon & Beauty Studio',
  'Grocery & General Store',
  'Electronics & Mobile Repair',
  'Home-Based Crafts & Gifts',
  'Fitness & Wellness Studio',
  'Coaching & Education',
  'Other Local Business',
];

const PLATFORM_OPTIONS = [
  'Instagram',
  'WhatsApp',
  'Facebook',
  'YouTube Shorts',
  'Google Business Profile',
  'LinkedIn',
  'X (Twitter)',
];

interface BusinessProfileViewProps {
  profile: BusinessProfile;
  storageMode: StorageMode;
  onSaveProfile: (updated: Omit<BusinessProfile, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
}

export function BusinessProfileView({
  profile,
  storageMode,
  onSaveProfile,
}: BusinessProfileViewProps) {
  const [businessName, setBusinessName] = useState(profile.businessName);
  const [category, setCategory] = useState(profile.category);
  const [description, setDescription] = useState(profile.description);
  const [location, setLocation] = useState(profile.location);
  const [products, setProducts] = useState(profile.products);
  const [targetAudience, setTargetAudience] = useState(profile.targetAudience);
  const [monthlyBudget, setMonthlyBudget] = useState(String(profile.monthlyBudget));
  const [preferredPlatforms, setPreferredPlatforms] = useState<string[]>(profile.preferredPlatforms);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBusinessName(profile.businessName);
    setCategory(profile.category);
    setDescription(profile.description);
    setLocation(profile.location);
    setProducts(profile.products);
    setTargetAudience(profile.targetAudience);
    setMonthlyBudget(String(profile.monthlyBudget));
    setPreferredPlatforms(profile.preferredPlatforms);
  }, [profile]);

  const togglePlatform = (platform: string) => {
    setPreferredPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform].slice(0, 8)
    );
  };

  const handleLoadDemo = () => {
    setBusinessName(DEMO_BUSINESS_PROFILE.businessName);
    setCategory(DEMO_BUSINESS_PROFILE.category);
    setDescription(DEMO_BUSINESS_PROFILE.description);
    setLocation(DEMO_BUSINESS_PROFILE.location);
    setProducts(DEMO_BUSINESS_PROFILE.products);
    setTargetAudience(DEMO_BUSINESS_PROFILE.targetAudience);
    setMonthlyBudget(String(DEMO_BUSINESS_PROFILE.monthlyBudget));
    setPreferredPlatforms(DEMO_BUSINESS_PROFILE.preferredPlatforms);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!businessName.trim() || !location.trim() || !products.trim() || !targetAudience.trim()) {
      setError('Please complete Business Name, Location, Products/Services, and Target Audience.');
      return;
    }

    const parsedBudget = Number(monthlyBudget);
    if (!Number.isFinite(parsedBudget) || parsedBudget < 0) {
      setError('Monthly marketing budget must be a valid non-negative number.');
      return;
    }

    setSaving(true);
    try {
      const isStillDefaultDemo =
        businessName.trim() === DEMO_BUSINESS_PROFILE.businessName &&
        location.trim() === DEMO_BUSINESS_PROFILE.location;
      await onSaveProfile({
        businessName: businessName.trim(),
        category: category.trim() || 'Local Business',
        description: description.trim(),
        location: location.trim(),
        products: products.trim(),
        targetAudience: targetAudience.trim(),
        monthlyBudget: parsedBudget,
        preferredPlatforms: preferredPlatforms.length > 0 ? preferredPlatforms : ['Instagram', 'WhatsApp'],
        isDemoData: isStillDefaultDemo,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save business profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Business Profile</h1>
          <p className="text-sm text-slate-400 mt-1">
            Every AI caption, campaign strategy, audience insight, and discount idea automatically uses this profile.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadDemo}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white bg-[#0F172A] hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Fill Rehan Fashion Store Demo
        </button>
      </div>

      {/* Transparency strip */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 bg-[#0F172A] border border-slate-800/90 rounded-lg px-4 py-3">
        <span className="font-medium text-slate-200">
          {storageMode === 'firebase' ? 'Cloud Storage: Firebase Firestore' : 'Local Demo Storage: Browser localStorage'}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          {profile.isDemoData
            ? 'Currently showing editable demonstration data (Rehan Fashion Store, Bidar, Karnataka).'
            : 'Custom business profile active.'}
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-6"
      >
        {error && (
          <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="bp-name" className="block text-sm font-medium text-slate-200">
              Business Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="bp-name"
              type="text"
              maxLength={120}
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g., Rehan Fashion Store"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bp-category" className="block text-sm font-medium text-slate-200">
              Business Category <span className="text-rose-400">*</span>
            </label>
            <select
              id="bp-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400 transition-colors"
            >
              {!CATEGORY_OPTIONS.includes(category) && category.trim() && (
                <option value={category}>{category}</option>
              )}
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bp-location" className="block text-sm font-medium text-slate-200">
              Location <span className="text-rose-400">*</span>
            </label>
            <input
              id="bp-location"
              type="text"
              maxLength={120}
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Bidar, Karnataka"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bp-budget" className="block text-sm font-medium text-slate-200">
              Monthly Marketing Budget (INR ₹) <span className="text-rose-400">*</span>
            </label>
            <input
              id="bp-budget"
              type="number"
              min={0}
              max={100000000}
              required
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              placeholder="12000"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm font-mono tabular-nums text-white placeholder-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="bp-desc" className="block text-sm font-medium text-slate-200">
            Business Description
          </label>
          <textarea
            id="bp-desc"
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your shop, specialty, pricing style, and what makes local customers love you..."
            className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="bp-products" className="block text-sm font-medium text-slate-200">
              Products or Services <span className="text-rose-400">*</span>
            </label>
            <input
              id="bp-products"
              type="text"
              maxLength={500}
              required
              value={products}
              onChange={(e) => setProducts(e.target.value)}
              placeholder="e.g., Shirts, jeans and casual wear"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bp-audience" className="block text-sm font-medium text-slate-200">
              Target Audience <span className="text-rose-400">*</span>
            </label>
            <input
              id="bp-audience"
              type="text"
              maxLength={300}
              required
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., Students and young adults"
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <span className="block text-sm font-medium text-slate-200">
            Preferred Social Media Platforms
          </span>
          <div className="flex flex-wrap gap-2">
            {PLATFORM_OPTIONS.map((platform) => {
              const selected = preferredPlatforms.includes(platform);
              return (
                <button
                  key={platform}
                  type="button"
                  onClick={() => togglePlatform(platform)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    selected
                      ? 'bg-teal-500/15 border-teal-400/60 text-teal-200'
                      : 'bg-[#080E1E] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-teal-400" />}
                  {platform}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 gap-4">
          <p className="text-xs text-slate-500">
            {profile.updatedAt
              ? `Last saved: ${new Date(profile.updatedAt).toLocaleString()}`
              : 'Not saved yet'}
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving Profile...' : 'Save Business Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
