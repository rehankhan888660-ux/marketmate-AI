import type {
  AiRecommendationReport,
  BusinessProfile,
  Campaign,
  ContentLanguage,
  CustomerSegment,
  OfferRecommendation,
} from '../types/marketing';

const AI_REQUEST_TIMEOUT_MS = 60_000;

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AI_REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('The AI request timed out. Please try again.');
    }
    throw new Error('Unable to reach the MARKETMATE AI server. Check your connection and try again.');
  } finally {
    clearTimeout(timeoutId);
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    throw new Error(`Server returned an unexpected response (HTTP ${res.status}). Please retry.`);
  }

  if (!res.ok) {
    const errMsg =
      (data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : null) || `Request failed with status ${res.status}.`;
    throw new Error(errMsg);
  }

  if (!data || typeof data !== 'object') {
    throw new Error('Received an empty AI response. Please try again.');
  }

  return data as T;
}

export async function checkBackendHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Backend server is unreachable.');
  return (await res.json()) as { ok: boolean; aiConfigured: boolean };
}

export interface GeneratedContentPayload {
  caption: string;
  promotionalContent: string;
  headlines: string[];
  hashtags: string[];
  callToAction: string;
  promoScript: string;
}

export async function generateMarketingContent(params: {
  businessProfile: BusinessProfile;
  productName: string;
  productDescription: string;
  targetAudience: string;
  platform: string;
  language: ContentLanguage;
  tone: string;
  objective: string;
}): Promise<GeneratedContentPayload> {
  return postJson<GeneratedContentPayload>('/api/ai/content', params);
}

export interface GeneratedCampaignPlan {
  strategy: string;
  description: string;
  suggestedContent: string;
  recommendedPlatform: string;
  schedule: string;
  budgetAllocation: string;
  successMetrics: string[];
}

export async function generateCampaignPlan(params: {
  businessProfile: BusinessProfile;
  name: string;
  product: string;
  targetAudience: string;
  objective: string;
  budget: number;
  duration: string;
  platform: string;
}): Promise<GeneratedCampaignPlan> {
  return postJson<GeneratedCampaignPlan>('/api/ai/campaign', params);
}

export async function generateCustomerSegments(params: {
  businessProfile: BusinessProfile;
}): Promise<{ note: string; segments: CustomerSegment[] }> {
  return postJson<{ note: string; segments: CustomerSegment[] }>('/api/ai/segments', params);
}

export async function generateOfferRecommendations(params: {
  businessProfile: BusinessProfile;
  productPrice: number;
  productCategory: string;
  targetAudience: string;
  objective: string;
  availableBudget: number;
}): Promise<{ budgetSummary: string; offers: OfferRecommendation[] }> {
  return postJson<{ budgetSummary: string; offers: OfferRecommendation[] }>('/api/ai/offers', params);
}

export async function generateAiRecommendations(params: {
  businessProfile: BusinessProfile;
  campaigns: Campaign[];
}): Promise<AiRecommendationReport> {
  const res = await postJson<Omit<AiRecommendationReport, 'generatedAt'>>('/api/ai/recommendations', params);
  return {
    ...res,
    generatedAt: new Date().toISOString(),
  };
}
