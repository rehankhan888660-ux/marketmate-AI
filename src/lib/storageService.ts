import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  BusinessProfile,
  Campaign,
  GeneratedContent,
  SavedOffer,
} from '../types/marketing';
import {
  DEMO_BUSINESS_PROFILE,
  DEMO_CAMPAIGNS,
  DEMO_GENERATED_CONTENTS,
  DEMO_SAVED_OFFERS,
} from '../data/demoData';

const LOCAL_STORAGE_KEY = 'marketmate_ai_demo_workspace_v1';

interface LocalWorkspaceData {
  profile: BusinessProfile;
  campaigns: Campaign[];
  contents: GeneratedContent[];
  offers: SavedOffer[];
}

function clampString(value: string | undefined | null, maxLen: number, fallback = ''): string {
  const clean = (value ?? fallback).trim();
  return clean.slice(0, maxLen);
}

function clampNumber(value: number | undefined | null, maxVal: number): number {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(maxVal, n);
}

function clampStringList(list: string[] | undefined | null, maxItems: number, maxItemLen = 160): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((s) => String(s).trim().slice(0, maxItemLen))
    .filter((s) => s.length > 0)
    .slice(0, maxItems);
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

// ---------- Local Demo Mode Persistence ----------

export function loadLocalWorkspace(): LocalWorkspaceData {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalWorkspaceData>;
      if (parsed.profile && Array.isArray(parsed.campaigns) && Array.isArray(parsed.contents)) {
        return {
          profile: parsed.profile,
          campaigns: parsed.campaigns,
          contents: parsed.contents,
          offers: Array.isArray(parsed.offers) ? parsed.offers : DEMO_SAVED_OFFERS,
        };
      }
    }
  } catch {
    // Fallback to default demo workspace if localStorage is corrupted
  }
  const initial: LocalWorkspaceData = {
    profile: DEMO_BUSINESS_PROFILE,
    campaigns: DEMO_CAMPAIGNS,
    contents: DEMO_GENERATED_CONTENTS,
    offers: DEMO_SAVED_OFFERS,
  };
  saveLocalWorkspace(initial);
  return initial;
}

export function saveLocalWorkspace(data: LocalWorkspaceData): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Could not save demo workspace to localStorage:', err);
  }
}

export function resetLocalWorkspace(): LocalWorkspaceData {
  const fresh: LocalWorkspaceData = {
    profile: { ...DEMO_BUSINESS_PROFILE, updatedAt: new Date().toISOString() },
    campaigns: DEMO_CAMPAIGNS.map((c) => ({ ...c })),
    contents: DEMO_GENERATED_CONTENTS.map((c) => ({ ...c })),
    offers: DEMO_SAVED_OFFERS.map((o) => ({ ...o })),
  };
  saveLocalWorkspace(fresh);
  return fresh;
}

// ---------- Firebase Firestore Persistence ----------

export async function fetchFirebaseWorkspace(uid: string): Promise<{
  profile: BusinessProfile | null;
  campaigns: Campaign[];
  contents: GeneratedContent[];
  offers: SavedOffer[];
}> {
  // 1. Business Profile
  let profile: BusinessProfile | null = null;
  const profilePath = `businessProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'businessProfiles', uid));
    if (snap.exists()) {
      const d = snap.data();
      profile = {
        ownerId: String(d.ownerId ?? uid),
        businessName: String(d.businessName ?? ''),
        category: String(d.category ?? ''),
        description: String(d.description ?? ''),
        location: String(d.location ?? ''),
        products: String(d.products ?? ''),
        targetAudience: String(d.targetAudience ?? ''),
        monthlyBudget: Number(d.monthlyBudget ?? 0),
        preferredPlatforms: Array.isArray(d.preferredPlatforms) ? d.preferredPlatforms.map(String) : [],
        isDemoData: Boolean(d.isDemoData),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  // 2. Campaigns
  const campaigns: Campaign[] = [];
  try {
    const q = query(collection(db, 'campaigns'), where('ownerId', '==', uid), limit(50));
    const snaps = await getDocs(q);
    snaps.forEach((docSnap) => {
      const d = docSnap.data();
      campaigns.push({
        id: docSnap.id,
        ownerId: String(d.ownerId ?? uid),
        name: String(d.name ?? ''),
        product: String(d.product ?? ''),
        targetAudience: String(d.targetAudience ?? ''),
        objective: String(d.objective ?? ''),
        budget: Number(d.budget ?? 0),
        duration: String(d.duration ?? ''),
        platform: String(d.platform ?? ''),
        status: (d.status as Campaign['status']) ?? 'Draft',
        strategy: String(d.strategy ?? ''),
        description: String(d.description ?? ''),
        suggestedContent: String(d.suggestedContent ?? ''),
        recommendedPlatform: String(d.recommendedPlatform ?? ''),
        schedule: String(d.schedule ?? ''),
        budgetAllocation: String(d.budgetAllocation ?? ''),
        successMetrics: Array.isArray(d.successMetrics) ? d.successMetrics.map(String) : [],
        reach: Number(d.reach ?? 0),
        engagement: Number(d.engagement ?? 0),
        clicks: Number(d.clicks ?? 0),
        conversions: Number(d.conversions ?? 0),
        spend: Number(d.spend ?? 0),
        isDemoData: Boolean(d.isDemoData),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      });
    });
    campaigns.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'campaigns');
  }

  // 3. Generated Contents
  const contents: GeneratedContent[] = [];
  try {
    const q = query(collection(db, 'generatedContents'), where('ownerId', '==', uid), limit(50));
    const snaps = await getDocs(q);
    snaps.forEach((docSnap) => {
      const d = docSnap.data();
      contents.push({
        id: docSnap.id,
        ownerId: String(d.ownerId ?? uid),
        productName: String(d.productName ?? ''),
        productDescription: String(d.productDescription ?? ''),
        targetAudience: String(d.targetAudience ?? ''),
        platform: String(d.platform ?? ''),
        language: (d.language as GeneratedContent['language']) ?? 'English',
        tone: String(d.tone ?? ''),
        objective: String(d.objective ?? ''),
        caption: String(d.caption ?? ''),
        promotionalContent: String(d.promotionalContent ?? ''),
        headlines: Array.isArray(d.headlines) ? d.headlines.map(String) : [],
        hashtags: Array.isArray(d.hashtags) ? d.hashtags.map(String) : [],
        callToAction: String(d.callToAction ?? ''),
        promoScript: String(d.promoScript ?? ''),
        createdAt: tsToIso(d.createdAt),
      });
    });
    contents.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'generatedContents');
  }

  // 4. Saved Offers
  const offers: SavedOffer[] = [];
  try {
    const q = query(collection(db, 'savedOffers'), where('ownerId', '==', uid), limit(50));
    const snaps = await getDocs(q);
    snaps.forEach((docSnap) => {
      const d = docSnap.data();
      offers.push({
        id: docSnap.id,
        ownerId: String(d.ownerId ?? uid),
        productPrice: Number(d.productPrice ?? 0),
        productCategory: String(d.productCategory ?? ''),
        targetAudience: String(d.targetAudience ?? ''),
        objective: String(d.objective ?? ''),
        availableBudget: Number(d.availableBudget ?? 0),
        title: String(d.title ?? ''),
        offerType: (d.offerType as SavedOffer['offerType']) ?? 'Discount',
        details: String(d.details ?? ''),
        rationale: String(d.rationale ?? ''),
        estimatedCost: Number(d.estimatedCost ?? 0),
        createdAt: tsToIso(d.createdAt),
      });
    });
    offers.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'savedOffers');
  }

  return { profile, campaigns, contents, offers };
}

export async function saveBusinessProfileToFirestore(
  uid: string,
  profile: Omit<BusinessProfile, 'ownerId' | 'createdAt' | 'updatedAt'>,
  existsInCloud: boolean
): Promise<BusinessProfile> {
  const path = `businessProfiles/${uid}`;
  const cleanEditable = {
    businessName: clampString(profile.businessName, 120, 'My Business'),
    category: clampString(profile.category, 80, 'Local Business'),
    description: clampString(profile.description, 1000, ''),
    location: clampString(profile.location, 120, 'India'),
    products: clampString(profile.products, 500, 'Products'),
    targetAudience: clampString(profile.targetAudience, 300, 'Local customers'),
    monthlyBudget: clampNumber(profile.monthlyBudget, 100000000),
    preferredPlatforms: clampStringList(profile.preferredPlatforms, 8, 50),
    isDemoData: Boolean(profile.isDemoData),
  };

  try {
    const ref = doc(db, 'businessProfiles', uid);
    if (existsInCloud) {
      await updateDoc(ref, {
        ...cleanEditable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...cleanEditable,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const now = new Date().toISOString();
    return {
      ownerId: uid,
      ...cleanEditable,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function createContentInFirestore(
  uid: string,
  input: Omit<GeneratedContent, 'id' | 'ownerId' | 'createdAt'>
): Promise<GeneratedContent> {
  const id = makeDocId('cnt');
  const path = `generatedContents/${id}`;
  const payload = {
    ownerId: uid,
    productName: clampString(input.productName, 120, 'Product'),
    productDescription: clampString(input.productDescription, 600, ''),
    targetAudience: clampString(input.targetAudience, 200, 'Local shoppers'),
    platform: clampString(input.platform, 50, 'Instagram'),
    language: (['English', 'Hindi', 'Kannada'].includes(input.language)
      ? input.language
      : 'English') as GeneratedContent['language'],
    tone: clampString(input.tone, 50, 'Friendly'),
    objective: clampString(input.objective, 80, 'Sales'),
    caption: clampString(input.caption, 2000, 'Caption'),
    promotionalContent: clampString(input.promotionalContent, 2500, 'Promotion'),
    headlines: clampStringList(input.headlines, 10, 180),
    hashtags: clampStringList(input.hashtags, 25, 60),
    callToAction: clampString(input.callToAction, 300, 'Visit us today'),
    promoScript: clampString(input.promoScript, 2500, 'Promo script'),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'generatedContents', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteContentInFirestore(id: string): Promise<void> {
  const path = `generatedContents/${id}`;
  try {
    await deleteDoc(doc(db, 'generatedContents', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCampaignInFirestore(
  uid: string,
  input: Omit<Campaign, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<Campaign> {
  const id = makeDocId('cmp');
  const path = `campaigns/${id}`;
  const validStatuses = ['Draft', 'Active', 'Paused', 'Completed'];
  const status = (validStatuses.includes(input.status) ? input.status : 'Draft') as Campaign['status'];
  const cleanFields = {
    ownerId: uid,
    name: clampString(input.name, 140, 'Marketing Campaign'),
    product: clampString(input.product, 140, 'Featured Product'),
    targetAudience: clampString(input.targetAudience, 240, 'Local shoppers'),
    objective: clampString(input.objective, 100, 'Increase sales'),
    budget: clampNumber(input.budget, 100000000),
    duration: clampString(input.duration, 80, '14 days'),
    platform: clampString(input.platform, 60, 'Instagram'),
    status,
    strategy: clampString(input.strategy, 3000, ''),
    description: clampString(input.description, 2000, ''),
    suggestedContent: clampString(input.suggestedContent, 2500, ''),
    recommendedPlatform: clampString(input.recommendedPlatform, 120, ''),
    schedule: clampString(input.schedule, 1500, ''),
    budgetAllocation: clampString(input.budgetAllocation, 1500, ''),
    successMetrics: clampStringList(input.successMetrics, 12, 160),
    reach: clampNumber(input.reach, 1000000000),
    engagement: clampNumber(input.engagement, 1000000000),
    clicks: clampNumber(input.clicks, 1000000000),
    conversions: clampNumber(input.conversions, 1000000000),
    spend: clampNumber(input.spend, 100000000),
    isDemoData: Boolean(input.isDemoData),
  };

  try {
    await setDoc(doc(db, 'campaigns', id), {
      ...cleanFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      ...cleanFields,
      id,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCampaignDetailsInFirestore(
  campaign: Campaign
): Promise<Campaign> {
  const path = `campaigns/${campaign.id}`;
  const validStatuses = ['Draft', 'Active', 'Paused', 'Completed'];
  const status = (validStatuses.includes(campaign.status) ? campaign.status : 'Draft') as Campaign['status'];
  const patch = {
    name: clampString(campaign.name, 140, 'Marketing Campaign'),
    product: clampString(campaign.product, 140, 'Featured Product'),
    targetAudience: clampString(campaign.targetAudience, 240, 'Local shoppers'),
    objective: clampString(campaign.objective, 100, 'Increase sales'),
    budget: clampNumber(campaign.budget, 100000000),
    duration: clampString(campaign.duration, 80, '14 days'),
    platform: clampString(campaign.platform, 60, 'Instagram'),
    status,
    strategy: clampString(campaign.strategy, 3000, ''),
    description: clampString(campaign.description, 2000, ''),
    suggestedContent: clampString(campaign.suggestedContent, 2500, ''),
    recommendedPlatform: clampString(campaign.recommendedPlatform, 120, ''),
    schedule: clampString(campaign.schedule, 1500, ''),
    budgetAllocation: clampString(campaign.budgetAllocation, 1500, ''),
    successMetrics: clampStringList(campaign.successMetrics, 12, 160),
    isDemoData: Boolean(campaign.isDemoData),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'campaigns', campaign.id), patch);
    return {
      ...campaign,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCampaignMetricsInFirestore(
  campaign: Campaign,
  metrics: {
    reach: number;
    engagement: number;
    clicks: number;
    conversions: number;
    spend: number;
    status: Campaign['status'];
    isDemoData: boolean;
  }
): Promise<Campaign> {
  const path = `campaigns/${campaign.id}`;
  const patch = {
    reach: clampNumber(metrics.reach, 1000000000),
    engagement: clampNumber(metrics.engagement, 1000000000),
    clicks: clampNumber(metrics.clicks, 1000000000),
    conversions: clampNumber(metrics.conversions, 1000000000),
    spend: clampNumber(metrics.spend, 100000000),
    status: metrics.status,
    isDemoData: Boolean(metrics.isDemoData),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'campaigns', campaign.id), patch);
    return {
      ...campaign,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCampaignInFirestore(id: string): Promise<void> {
  const path = `campaigns/${id}`;
  try {
    await deleteDoc(doc(db, 'campaigns', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSavedOfferInFirestore(
  uid: string,
  input: Omit<SavedOffer, 'id' | 'ownerId' | 'createdAt'>
): Promise<SavedOffer> {
  const id = makeDocId('ofr');
  const path = `savedOffers/${id}`;
  const validTypes = ['Discount', 'Bundle', 'Seasonal', 'Loyalty', 'Festival'];
  const offerType = (validTypes.includes(input.offerType) ? input.offerType : 'Discount') as SavedOffer['offerType'];
  const payload = {
    ownerId: uid,
    productPrice: clampNumber(input.productPrice, 100000000),
    productCategory: clampString(input.productCategory, 100, 'Retail'),
    targetAudience: clampString(input.targetAudience, 200, 'Local shoppers'),
    objective: clampString(input.objective, 120, 'Boost sales'),
    availableBudget: clampNumber(input.availableBudget, 100000000),
    title: clampString(input.title, 160, 'Promotional Offer'),
    offerType,
    details: clampString(input.details, 1500, 'Offer details'),
    rationale: clampString(input.rationale, 1500, 'Business benefit'),
    estimatedCost: clampNumber(input.estimatedCost, 100000000),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'savedOffers', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSavedOfferInFirestore(id: string): Promise<void> {
  const path = `savedOffers/${id}`;
  try {
    await deleteDoc(doc(db, 'savedOffers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
