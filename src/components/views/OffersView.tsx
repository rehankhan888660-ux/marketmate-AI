import React, { useState } from 'react';
import { BookmarkPlus, Check, Info, Loader2, Percent, Sparkles, Trash2 } from 'lucide-react';
import { generateOfferRecommendations } from '../../lib/apiClient';
import type {
  BusinessProfile,
  OfferRecommendation,
  OfferType,
  SavedOffer,
} from '../../types/marketing';

const OFFER_OBJECTIVES = [
  'Increase order volume',
  'Lift average bill size',
  'Attract first-time walk-ins',
  'Reward repeat buyers',
  'Boost festival & weekend footfall',
];

interface OffersViewProps {
  profile: BusinessProfile;
  savedOffers: SavedOffer[];
  globalSearch: string;
  onSaveOffer: (offer: Omit<SavedOffer, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  onDeleteOffer: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function OffersView({
  profile,
  savedOffers,
  globalSearch,
  onSaveOffer,
  onDeleteOffer,
  onNotify,
}: OffersViewProps) {
  const [productPrice, setProductPrice] = useState('999');
  const [productCategory, setProductCategory] = useState(profile.category || 'Casual Wear');
  const [targetAudience, setTargetAudience] = useState(profile.targetAudience);
  const [objective, setObjective] = useState(OFFER_OBJECTIVES[0]);
  const [availableBudget, setAvailableBudget] = useState('4500');

  const [loading, setLoading] = useState(false);
  const [savingTitle, setSavingTitle] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [budgetSummary, setBudgetSummary] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<OfferRecommendation[]>([]);
  const [typeFilter, setTypeFilter] = useState<'All' | OfferType>('All');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(productPrice);
    const budgetNum = Number(availableBudget);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError('Enter a valid product price greater than 0.');
      return;
    }
    if (!Number.isFinite(budgetNum) || budgetNum < 0) {
      setError('Enter a valid non-negative promotional budget.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await generateOfferRecommendations({
        businessProfile: profile,
        productPrice: priceNum,
        productCategory: productCategory.trim() || profile.category,
        targetAudience: targetAudience.trim() || profile.targetAudience,
        objective,
        availableBudget: budgetNum,
      });
      setRecommendations(res.offers);
      setBudgetSummary(res.budgetSummary);
      onNotify('success', 'Offer ideas generated', `Created ${res.offers.length} promotional strategies.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate offer recommendations.';
      setError(msg);
      onNotify('error', 'Offer generation failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (offer: OfferRecommendation) => {
    setSavingTitle(offer.title);
    try {
      await onSaveOffer({
        productPrice: Number(productPrice) || 0,
        productCategory: productCategory.trim() || profile.category,
        targetAudience: targetAudience.trim() || profile.targetAudience,
        objective,
        availableBudget: Number(availableBudget) || 0,
        title: offer.title,
        offerType: offer.offerType,
        details: offer.details,
        rationale: offer.rationale,
        estimatedCost: offer.estimatedCost,
      });
    } finally {
      setSavingTitle(null);
    }
  };

  const visibleOffers = recommendations.filter(
    (o) => typeFilter === 'All' || o.offerType === typeFilter
  );

  const q = globalSearch.trim().toLowerCase();
  const filteredSaved = q
    ? savedOffers.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.offerType.toLowerCase().includes(q) ||
          o.details.toLowerCase().includes(q)
      )
    : savedOffers;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Offers & Discounts</h1>
        <p className="text-sm text-slate-400 mt-1">
          Generate margin-conscious discounts, bundle offers, seasonal promotions, loyalty rewards, and festival deals with cost estimates.
        </p>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleGenerate}
        className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-6 space-y-5"
      >
        {error && (
          <div
            role="alert"
            className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300 flex items-center justify-between gap-3"
          >
            <span>{error}</span>
            <button
              type="submit"
              disabled={loading}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="of-price" className="block text-sm font-medium text-slate-200">
              Product Price (INR ₹)
            </label>
            <input
              id="of-price"
              type="number"
              min={1}
              required
              value={productPrice}
              onChange={(e) => setProductPrice(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="of-cat" className="block text-sm font-medium text-slate-200">
              Product Category
            </label>
            <input
              id="of-cat"
              type="text"
              maxLength={100}
              required
              value={productCategory}
              onChange={(e) => setProductCategory(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="of-aud" className="block text-sm font-medium text-slate-200">
              Target Audience
            </label>
            <input
              id="of-aud"
              type="text"
              maxLength={200}
              required
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="of-obj" className="block text-sm font-medium text-slate-200">
              Business Objective
            </label>
            <select
              id="of-obj"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-teal-400"
            >
              {OFFER_OBJECTIVES.map((obj) => (
                <option key={obj} value={obj}>
                  {obj}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="of-budget" className="block text-sm font-medium text-slate-200">
              Available Budget (INR ₹)
            </label>
            <input
              id="of-budget"
              type="number"
              min={0}
              required
              value={availableBudget}
              onChange={(e) => setAvailableBudget(e.target.value)}
              className="w-full rounded-lg bg-[#080E1E] border border-slate-700/90 px-3.5 py-2.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            All promotional costs and expected outcomes are clearly labeled AI estimates.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 transition-colors whitespace-nowrap cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Generating Offers...' : 'Generate Offer Ideas'}
          </button>
        </div>
      </form>

      {/* AI Generated Offers */}
      {loading ? (
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-12 text-center space-y-3">
          <Loader2 className="w-7 h-7 text-teal-400 animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-200">
            Calculating discounts, bundles, seasonal, loyalty, and festival offers...
          </p>
        </div>
      ) : recommendations.length > 0 ? (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-white">AI Offer Recommendations</h2>
              {budgetSummary && <p className="text-xs text-slate-400 mt-0.5">{budgetSummary}</p>}
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#0F172A] border border-slate-800 rounded-lg overflow-x-auto">
              {(['All', 'Discount', 'Bundle', 'Seasonal', 'Loyalty', 'Festival'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === t ? 'bg-slate-800 text-teal-300' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleOffers.map((offer, idx) => {
              const alreadySaved = savedOffers.some(
                (s) => s.title === offer.title && s.offerType === offer.offerType
              );
              return (
              <article
                key={`${offer.title}-${idx}`}
                className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-purple-300 font-medium">
                        {offer.offerType} Offer · Estimated Promo Cost: ₹
                        {offer.estimatedCost.toLocaleString('en-IN')} (Estimate)
                      </p>
                      <h3 className="text-base font-semibold text-white mt-1">{offer.title}</h3>
                    </div>
                    <button
                      type="button"
                      disabled={savingTitle === offer.title || alreadySaved}
                      onClick={() => void handleSave(offer)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-65 text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {savingTitle === offer.title ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : alreadySaved ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <BookmarkPlus className="w-3.5 h-3.5" />
                      )}
                      {alreadySaved ? 'Saved' : 'Save'}
                    </button>
                  </div>

                  <p className="text-sm text-slate-200 leading-relaxed">{offer.details}</p>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-400">Why this helps your business</p>
                    <p className="text-sm text-slate-300 leading-relaxed">{offer.rationale}</p>
                  </div>

                  <p className="text-xs text-amber-300/90">
                    Estimated impact: {offer.expectedImpact}
                  </p>
                </div>
              </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-10 text-center space-y-2">
          <Percent className="w-7 h-7 text-slate-600 mx-auto" />
          <p className="text-sm font-medium text-slate-300">No new offer batch generated yet</p>
          <p className="text-xs text-slate-500">
            Enter your product price and budget above, then click Generate Offer Ideas to get Discount, Bundle, Seasonal, Loyalty, and Festival options.
          </p>
        </div>
      )}

      {/* Saved Offers Archive */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Saved Offers ({filteredSaved.length})</h2>
        {filteredSaved.length === 0 ? (
          <div className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-8 text-center text-sm text-slate-400">
            No saved offers yet. Generate offers above and click Save to keep your favorites.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSaved.map((offer) => (
              <article
                key={offer.id}
                className="bg-[#0F172A] border border-slate-800/90 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">
                      {offer.offerType} · Est. Cost ₹{offer.estimatedCost.toLocaleString('en-IN')} (Estimate) ·{' '}
                      {offer.productCategory}
                    </p>
                    <h3 className="text-base font-semibold text-white mt-0.5">{offer.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteOffer(offer.id)}
                    aria-label={`Delete ${offer.title}`}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">{offer.details}</p>
                <p className="text-xs text-slate-400 leading-relaxed">{offer.rationale}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
