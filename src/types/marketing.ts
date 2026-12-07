export type NavSection =
  | 'overview'
  | 'profile'
  | 'content'
  | 'campaigns'
  | 'insights'
  | 'offers'
  | 'analytics'
  | 'recommendations'
  | 'settings';

export type ContentLanguage = 'English' | 'Hindi' | 'Kannada';
export type CampaignStatus = 'Draft' | 'Active' | 'Paused' | 'Completed';
export type OfferType = 'Discount' | 'Bundle' | 'Seasonal' | 'Loyalty' | 'Festival';
export type StorageMode = 'firebase' | 'demo-local';

export interface BusinessProfile {
  ownerId: string;
  businessName: string;
  category: string;
  description: string;
  location: string;
  products: string;
  targetAudience: string;
  monthlyBudget: number;
  preferredPlatforms: string[];
  isDemoData: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GeneratedContent {
  id: string;
  ownerId: string;
  productName: string;
  productDescription: string;
  targetAudience: string;
  platform: string;
  language: ContentLanguage;
  tone: string;
  objective: string;
  caption: string;
  promotionalContent: string;
  headlines: string[];
  hashtags: string[];
  callToAction: string;
  promoScript: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  ownerId: string;
  name: string;
  product: string;
  targetAudience: string;
  objective: string;
  budget: number;
  duration: string;
  platform: string;
  status: CampaignStatus;
  strategy: string;
  description: string;
  suggestedContent: string;
  recommendedPlatform: string;
  schedule: string;
  budgetAllocation: string;
  successMetrics: string[];
  reach: number;
  engagement: number;
  clicks: number;
  conversions: number;
  spend: number;
  isDemoData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSegment {
  name: string;
  shareEstimate: string;
  interests: string[];
  buyingBehaviour: string;
  marketingApproach: string;
  recommendedPlatform: string;
  bestTimeToReach: string;
  isSampleData?: boolean;
}

export interface OfferRecommendation {
  title: string;
  offerType: OfferType;
  details: string;
  rationale: string;
  estimatedCost: number;
  expectedImpact: string;
}

export interface SavedOffer {
  id: string;
  ownerId: string;
  productPrice: number;
  productCategory: string;
  targetAudience: string;
  objective: string;
  availableBudget: number;
  title: string;
  offerType: OfferType;
  details: string;
  rationale: string;
  estimatedCost: number;
  createdAt: string;
}

export interface AiRecommendationReport {
  dataBasisNote: string;
  performingWell: string[];
  needsImprovement: string[];
  betterAudiences: string[];
  contentChanges: string[];
  budgetOptimization: string[];
  nextCampaign: {
    title: string;
    objective: string;
    platform: string;
    estimatedBudget: number;
    rationale: string;
    actionSteps: string[];
  };
  generatedAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
