import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('GEMINI_API_KEY is not configured on the server. Please configure it in Settings > Secrets.');
    (err as Error & { status?: number }).status = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeText(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function sanitizeNumber(value: unknown, min: number, max: number, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function sanitizeStringArray(value: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxItemLen));
}

interface BusinessContext {
  businessName: string;
  category: string;
  description: string;
  location: string;
  products: string;
  targetAudience: string;
  monthlyBudget: number;
  preferredPlatforms: string[];
}

function extractBusinessContext(raw: unknown): BusinessContext {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    businessName: sanitizeText(obj.businessName, 120, 'Small Business'),
    category: sanitizeText(obj.category, 80, 'Local Retail'),
    description: sanitizeText(obj.description, 1000, ''),
    location: sanitizeText(obj.location, 120, 'India'),
    products: sanitizeText(obj.products, 500, 'Products and Services'),
    targetAudience: sanitizeText(obj.targetAudience, 300, 'Local customers'),
    monthlyBudget: sanitizeNumber(obj.monthlyBudget, 0, 100000000, 10000),
    preferredPlatforms: sanitizeStringArray(obj.preferredPlatforms, 8, 50),
  };
}

function formatBusinessPromptBlock(ctx: BusinessContext): string {
  return [
    `Business Name: ${ctx.businessName}`,
    `Category: ${ctx.category}`,
    `Location: ${ctx.location}`,
    `Description: ${ctx.description || 'Not provided'}`,
    `Products/Services: ${ctx.products}`,
    `Target Audience: ${ctx.targetAudience}`,
    `Monthly Marketing Budget: INR ${ctx.monthlyBudget}`,
    `Preferred Platforms: ${ctx.preferredPlatforms.join(', ') || 'Instagram, WhatsApp'}`,
  ].join('\n');
}

async function generateStructuredJson<T>(params: {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const ai = getGeminiClient();
  let lastError: unknown = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: params.prompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.schema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Model returned an empty response.');
      }
      return JSON.parse(rawText) as T;
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      const isRetryable =
        message.includes('429') ||
        message.includes('RESOURCE_EXHAUSTED') ||
        message.includes('503') ||
        message.includes('500') ||
        message.includes('UNAVAILABLE') ||
        message.includes('overloaded');
      if (!isRetryable || attempt === 2) {
        break;
      }
      const delayMs = 1200 * Math.pow(2, attempt) + Math.floor(Math.random() * 350);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
}

function handleApiError(res: Response, error: unknown): void {
  const message = error instanceof Error ? error.message : 'An unexpected AI service error occurred.';
  const statusFromErr = (error as { status?: number })?.status;

  if (message.includes('GEMINI_API_KEY')) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      code: 'API_KEY_MISSING',
    });
    return;
  }
  if (statusFromErr === 503 || message.includes('UNAVAILABLE') || message.includes('overloaded')) {
    res.status(503).json({
      error: 'Gemini AI service is temporarily busy. Please try again in a moment.',
      code: 'UPSTREAM_UNAVAILABLE',
    });
    return;
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({
      error: 'AI rate limit reached. Please wait a few seconds and try again.',
      code: 'RATE_LIMITED',
    });
    return;
  }
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID') || message.includes('403')) {
    res.status(403).json({
      error: 'Gemini API authentication failed. Please verify the API key in Settings > Secrets.',
      code: 'AUTH_FAILED',
    });
    return;
  }

  console.error('[API Error]', message);
  res.status(500).json({
    error: 'Unable to complete AI generation right now. Please try again.',
    code: 'AI_ERROR',
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const key = process.env.GEMINI_API_KEY;
    res.json({
      ok: true,
      aiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY'),
      model: GEMINI_MODEL,
    });
  });

  // FEATURE 2: AI CONTENT STUDIO
  app.post('/api/ai/content', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const business = extractBusinessContext(body.businessProfile);
      const productName = sanitizeText(body.productName, 120);
      const productDescription = sanitizeText(body.productDescription, 600);
      const targetAudience = sanitizeText(body.targetAudience, 200, business.targetAudience);
      const platform = sanitizeText(body.platform, 50, 'Instagram');
      const rawLang = sanitizeText(body.language, 20, 'English');
      const language = ['English', 'Hindi', 'Kannada'].includes(rawLang) ? rawLang : 'English';
      const tone = sanitizeText(body.tone, 50, 'Friendly & Energetic');
      const objective = sanitizeText(body.objective, 80, 'Drive Store Visits & Sales');

      if (!productName) {
        res.status(400).json({ error: 'Product name is required.' });
        return;
      }

      const languageGuidance =
        language === 'Hindi'
          ? 'Write all generated marketing copy (caption, promotionalContent, headlines, callToAction, promoScript) in natural, fluent Hindi using Devanagari script. Hashtags may mix Hindi/Hinglish and English tags suitable for Indian social media.'
          : language === 'Kannada'
            ? 'Write all generated marketing copy (caption, promotionalContent, headlines, callToAction, promoScript) in natural, fluent Kannada using Kannada script. Hashtags may mix Kannada and local English tags (like Bidar/Karnataka) suitable for social media.'
            : 'Write all generated marketing copy in crisp, engaging English tailored for local small business customers.';

      const result = await generateStructuredJson<{
        caption: string;
        promotionalContent: string;
        headlines: string[];
        hashtags: string[];
        callToAction: string;
        promoScript: string;
      }>({
        systemInstruction:
          'You are MARKETMATE AI, an expert small-business marketing copywriter specializing in local retail, cafes, salons, and home businesses across India. Produce practical, ready-to-post marketing copy grounded strictly in the provided business profile. Never fabricate fake discounts unless requested.',
        prompt: `Generate a complete marketing content kit for the following small business:\n\n${formatBusinessPromptBlock(business)}\n\nContent Request:\n- Product/Offer: ${productName}\n- Product Details: ${productDescription || 'Highlight key quality, value, and local availability.'}\n- Target Audience: ${targetAudience}\n- Social Media Platform: ${platform}\n- Language: ${language}\n- Tone: ${tone}\n- Campaign Objective: ${objective}\n\n${languageGuidance}\n\nProvide:\n1. caption: Ready-to-post ${platform} caption\n2. promotionalContent: Detailed promotional message suitable for WhatsApp broadcast, flyers, or post body\n3. headlines: 4 catchy headlines\n4. hashtags: 8-12 relevant local and category hashtags starting with #\n5. callToAction: Clear, compelling call-to-action line\n6. promoScript: A 20-30 second short video/Reel/Status promotional script with visual and spoken cues.`,
        schema: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING },
            promotionalContent: { type: Type.STRING },
            headlines: { type: Type.ARRAY, items: { type: Type.STRING } },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            callToAction: { type: Type.STRING },
            promoScript: { type: Type.STRING },
          },
          required: ['caption', 'promotionalContent', 'headlines', 'hashtags', 'callToAction', 'promoScript'],
        },
      });

      const validated = {
        caption: sanitizeText(result.caption, 2000),
        promotionalContent: sanitizeText(result.promotionalContent, 2500),
        headlines: sanitizeStringArray(result.headlines, 10, 180),
        hashtags: sanitizeStringArray(result.hashtags, 25, 60).map((tag) => (tag.startsWith('#') ? tag : `#${tag.replace(/\s+/g, '')}`)),
        callToAction: sanitizeText(result.callToAction, 300),
        promoScript: sanitizeText(result.promoScript, 2500),
      };

      if (!validated.caption || !validated.promotionalContent) {
        throw new Error('Incomplete content generated by AI.');
      }

      res.json(validated);
    } catch (error) {
      handleApiError(res, error);
    }
  });

  // FEATURE 3: CAMPAIGN PLANNER
  app.post('/api/ai/campaign', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const business = extractBusinessContext(body.businessProfile);
      const name = sanitizeText(body.name, 140);
      const product = sanitizeText(body.product, 140);
      const targetAudience = sanitizeText(body.targetAudience, 240, business.targetAudience);
      const objective = sanitizeText(body.objective, 100, 'Increase Sales');
      const budget = sanitizeNumber(body.budget, 0, 100000000, 5000);
      const duration = sanitizeText(body.duration, 80, '14 days');
      const platform = sanitizeText(body.platform, 60, 'Instagram & WhatsApp');

      if (!name || !product) {
        res.status(400).json({ error: 'Campaign name and product are required.' });
        return;
      }

      const result = await generateStructuredJson<{
        strategy: string;
        description: string;
        suggestedContent: string;
        recommendedPlatform: string;
        schedule: string;
        budgetAllocation: string;
        successMetrics: string[];
      }>({
        systemInstruction:
          'You are MARKETMATE AI, a practical small-business marketing strategist. Create realistic, affordable campaign plans in INR tailored to local businesses with limited budgets. Keep every recommendation concrete and immediately executable.',
        prompt: `Create a structured marketing campaign plan for:\n\n${formatBusinessPromptBlock(business)}\n\nCampaign Inputs:\n- Campaign Name: ${name}\n- Featured Product/Service: ${product}\n- Target Audience: ${targetAudience}\n- Marketing Objective: ${objective}\n- Total Budget: INR ${budget}\n- Duration: ${duration}\n- Primary Platform: ${platform}\n\nProvide:\n- strategy: Step-by-step campaign strategy\n- description: Concise executive overview of the campaign\n- suggestedContent: Specific post/reel/WhatsApp content ideas\n- recommendedPlatform: Best primary + secondary platform recommendation with reason\n- schedule: Practical posting & outreach schedule across the ${duration} duration\n- budgetAllocation: Exact breakdown of INR ${budget} across ads, creatives, and promotional offers\n- successMetrics: 4-6 measurable KPIs to track.`,
        schema: {
          type: Type.OBJECT,
          properties: {
            strategy: { type: Type.STRING },
            description: { type: Type.STRING },
            suggestedContent: { type: Type.STRING },
            recommendedPlatform: { type: Type.STRING },
            schedule: { type: Type.STRING },
            budgetAllocation: { type: Type.STRING },
            successMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'strategy',
            'description',
            'suggestedContent',
            'recommendedPlatform',
            'schedule',
            'budgetAllocation',
            'successMetrics',
          ],
        },
      });

      res.json({
        strategy: sanitizeText(result.strategy, 3000),
        description: sanitizeText(result.description, 2000),
        suggestedContent: sanitizeText(result.suggestedContent, 2500),
        recommendedPlatform: sanitizeText(result.recommendedPlatform, 120),
        schedule: sanitizeText(result.schedule, 1500),
        budgetAllocation: sanitizeText(result.budgetAllocation, 1500),
        successMetrics: sanitizeStringArray(result.successMetrics, 12, 160),
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  // FEATURE 4: CUSTOMER SEGMENTATION
  app.post('/api/ai/segments', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const business = extractBusinessContext(body.businessProfile);

      const result = await generateStructuredJson<{
        note: string;
        segments: Array<{
          name: string;
          shareEstimate: string;
          interests: string[];
          buyingBehaviour: string;
          marketingApproach: string;
          recommendedPlatform: string;
          bestTimeToReach: string;
        }>;
      }>({
        systemInstruction:
          'You are MARKETMATE AI, a small-business customer insights strategist. Identify realistic customer segments for the given local business profile. Explicitly acknowledge in the note that these are AI-estimated audience personas based on the business profile rather than measured CRM customer records.',
        prompt: `Analyze the following small business and generate 6 distinct, actionable customer segments (such as Students, Working Professionals, Families, Local Walk-in Customers, Online Shoppers, and Repeat Customers — adapted specifically to this business):\n\n${formatBusinessPromptBlock(business)}\n\nFor each segment return: name, shareEstimate (e.g. "Est. 25% of local demand"), interests (3-5 concrete interests), buyingBehaviour, marketingApproach, recommendedPlatform, and bestTimeToReach.`,
        schema: {
          type: Type.OBJECT,
          properties: {
            note: { type: Type.STRING },
            segments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  shareEstimate: { type: Type.STRING },
                  interests: { type: Type.ARRAY, items: { type: Type.STRING } },
                  buyingBehaviour: { type: Type.STRING },
                  marketingApproach: { type: Type.STRING },
                  recommendedPlatform: { type: Type.STRING },
                  bestTimeToReach: { type: Type.STRING },
                },
                required: [
                  'name',
                  'shareEstimate',
                  'interests',
                  'buyingBehaviour',
                  'marketingApproach',
                  'recommendedPlatform',
                  'bestTimeToReach',
                ],
              },
            },
          },
          required: ['note', 'segments'],
        },
      });

      const segments = Array.isArray(result.segments)
        ? result.segments.slice(0, 8).map((seg) => ({
            name: sanitizeText(seg.name, 80, 'Customer Segment'),
            shareEstimate: sanitizeText(seg.shareEstimate, 80, 'Estimated persona'),
            interests: sanitizeStringArray(seg.interests, 6, 80),
            buyingBehaviour: sanitizeText(seg.buyingBehaviour, 500),
            marketingApproach: sanitizeText(seg.marketingApproach, 500),
            recommendedPlatform: sanitizeText(seg.recommendedPlatform, 80),
            bestTimeToReach: sanitizeText(seg.bestTimeToReach, 80),
          }))
        : [];

      res.json({
        note: sanitizeText(
          result.note,
          400,
          'AI-estimated audience segments derived from your business profile (not real customer CRM records).'
        ),
        segments,
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  // FEATURE 5: OFFERS AND DISCOUNTS
  app.post('/api/ai/offers', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const business = extractBusinessContext(body.businessProfile);
      const productPrice = sanitizeNumber(body.productPrice, 1, 100000000, 999);
      const productCategory = sanitizeText(body.productCategory, 100, business.category);
      const targetAudience = sanitizeText(body.targetAudience, 200, business.targetAudience);
      const objective = sanitizeText(body.objective, 120, 'Increase order volume');
      const availableBudget = sanitizeNumber(body.availableBudget, 0, 100000000, 5000);

      const result = await generateStructuredJson<{
        budgetSummary: string;
        offers: Array<{
          title: string;
          offerType: 'Discount' | 'Bundle' | 'Seasonal' | 'Loyalty' | 'Festival';
          details: string;
          rationale: string;
          estimatedCost: number;
          expectedImpact: string;
        }>;
      }>({
        systemInstruction:
          'You are MARKETMATE AI, a pricing and promotions advisor for small businesses. Design profitable promotional offers that protect margins and fit within the available promotional budget in INR. Clearly keep all cost figures realistic and labeled as estimates.',
        prompt: `Recommend 5 tailored promotional offers — one for each type: Discount, Bundle, Seasonal, Loyalty, and Festival — for this business:\n\n${formatBusinessPromptBlock(business)}\n\nOffer Inputs:\n- Typical Product Price: INR ${productPrice}\n- Product Category: ${productCategory}\n- Target Audience: ${targetAudience}\n- Business Objective: ${objective}\n- Available Promotional Budget: INR ${availableBudget}\n\nFor each offer provide:\n- title: Short memorable offer name\n- offerType: Exactly one of "Discount", "Bundle", "Seasonal", "Loyalty", "Festival"\n- details: Concrete offer mechanics and terms\n- rationale: Why this offer benefits the business and protects margin\n- estimatedCost: Numeric estimated promotional cost in INR (within or proportional to the INR ${availableBudget} budget)\n- expectedImpact: Concise qualitative/estimated outcome clearly framed as an estimate.`,
        schema: {
          type: Type.OBJECT,
          properties: {
            budgetSummary: { type: Type.STRING },
            offers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  offerType: { type: Type.STRING },
                  details: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                  estimatedCost: { type: Type.NUMBER },
                  expectedImpact: { type: Type.STRING },
                },
                required: ['title', 'offerType', 'details', 'rationale', 'estimatedCost', 'expectedImpact'],
              },
            },
          },
          required: ['budgetSummary', 'offers'],
        },
      });

      const validTypes = new Set(['Discount', 'Bundle', 'Seasonal', 'Loyalty', 'Festival']);
      const offers = Array.isArray(result.offers)
        ? result.offers.slice(0, 6).map((offer) => ({
            title: sanitizeText(offer.title, 160, 'Promotional Offer'),
            offerType: (validTypes.has(offer.offerType) ? offer.offerType : 'Discount') as
              | 'Discount'
              | 'Bundle'
              | 'Seasonal'
              | 'Loyalty'
              | 'Festival',
            details: sanitizeText(offer.details, 1500),
            rationale: sanitizeText(offer.rationale, 1500),
            estimatedCost: sanitizeNumber(offer.estimatedCost, 0, 100000000, 0),
            expectedImpact: sanitizeText(offer.expectedImpact, 300),
          }))
        : [];

      res.json({
        budgetSummary: sanitizeText(result.budgetSummary, 600),
        offers,
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  // FEATURE 7: AI RECOMMENDATIONS
  app.post('/api/ai/recommendations', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const business = extractBusinessContext(body.businessProfile);
      const rawCampaigns = Array.isArray(body.campaigns) ? body.campaigns.slice(0, 25) : [];

      const campaignsSummary = rawCampaigns.map((c: unknown) => {
        const item = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
        const reach = sanitizeNumber(item.reach, 0, 1000000000, 0);
        const clicks = sanitizeNumber(item.clicks, 0, 1000000000, 0);
        const conversions = sanitizeNumber(item.conversions, 0, 1000000000, 0);
        const ctr = reach > 0 ? ((clicks / reach) * 100).toFixed(2) : '0.00';
        const cvr = clicks > 0 ? ((conversions / clicks) * 100).toFixed(2) : '0.00';
        return {
          name: sanitizeText(item.name, 140, 'Untitled Campaign'),
          platform: sanitizeText(item.platform, 60, 'Instagram'),
          status: sanitizeText(item.status, 30, 'Draft'),
          budget: sanitizeNumber(item.budget, 0, 100000000, 0),
          spend: sanitizeNumber(item.spend, 0, 100000000, 0),
          reach,
          engagement: sanitizeNumber(item.engagement, 0, 1000000000, 0),
          clicks,
          conversions,
          ctrPercent: ctr,
          conversionRatePercent: cvr,
          isDemoData: Boolean(item.isDemoData),
        };
      });

      const hasAnyDemo = campaignsSummary.some((c) => c.isDemoData);
      const hasAnyLiveMetrics = campaignsSummary.some((c) => !c.isDemoData && (c.reach > 0 || c.clicks > 0 || c.spend > 0));
      const hasAnyMetrics = campaignsSummary.some((c) => c.reach > 0 || c.clicks > 0 || c.spend > 0);

      const dataDisclosure = !campaignsSummary.length
        ? 'NO CAMPAIGN DATA PROVIDED. Do NOT invent past campaign performance results. Base your advice solely on the business profile and clearly state that performance history is missing.'
        : !hasAnyMetrics
          ? 'CAMPAIGNS EXIST BUT NO PERFORMANCE METRICS HAVE BEEN LOGGED YET. Do NOT invent reach, clicks, or conversions. Explain what metrics to start logging and give profile-based strategy advice.'
          : hasAnyDemo && !hasAnyLiveMetrics
            ? 'ALL PROVIDED CAMPAIGN METRICS ARE LABELED AS DEMO DATA. Explicitly state in dataBasisNote that this analysis is based on demonstration data, not real live store sales.'
            : 'Analyze ONLY the provided campaign metrics accurately without inventing numbers.';

      const result = await generateStructuredJson<{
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
      }>({
        systemInstruction:
          'You are MARKETMATE AI, a data-honest marketing optimization advisor for small businesses. Never invent campaign metrics or claim demo data is real sales data. Give concrete, prioritized actions in plain language.',
        prompt: `Analyze the marketing situation for this small business and produce actionable recommendations.\n\n${formatBusinessPromptBlock(business)}\n\nData Integrity Rule:\n${dataDisclosure}\n\nAvailable Campaigns Data (JSON):\n${JSON.stringify(campaignsSummary, null, 2)}\n\nReturn:\n- dataBasisNote: One transparent sentence explaining what data this analysis is based on (demo data, user-logged campaigns, or profile-only).\n- performingWell: 3-4 concrete observations (if no metrics exist, note strengths in the business profile/setup instead of inventing results).\n- needsImprovement: 3-4 concrete bottlenecks or gaps.\n- betterAudiences: 3-4 refined audience targeting ideas.\n- contentChanges: 3-4 specific content format/copy adjustments.\n- budgetOptimization: 3-4 practical INR budget reallocation tips.\n- nextCampaign: A concrete recommended next campaign (title, objective, platform, estimatedBudget in INR, rationale, and 3-4 actionSteps).`,
        schema: {
          type: Type.OBJECT,
          properties: {
            dataBasisNote: { type: Type.STRING },
            performingWell: { type: Type.ARRAY, items: { type: Type.STRING } },
            needsImprovement: { type: Type.ARRAY, items: { type: Type.STRING } },
            betterAudiences: { type: Type.ARRAY, items: { type: Type.STRING } },
            contentChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
            budgetOptimization: { type: Type.ARRAY, items: { type: Type.STRING } },
            nextCampaign: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                objective: { type: Type.STRING },
                platform: { type: Type.STRING },
                estimatedBudget: { type: Type.NUMBER },
                rationale: { type: Type.STRING },
                actionSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['title', 'objective', 'platform', 'estimatedBudget', 'rationale', 'actionSteps'],
            },
          },
          required: [
            'dataBasisNote',
            'performingWell',
            'needsImprovement',
            'betterAudiences',
            'contentChanges',
            'budgetOptimization',
            'nextCampaign',
          ],
        },
      });

      res.json({
        dataBasisNote: sanitizeText(result.dataBasisNote, 400),
        performingWell: sanitizeStringArray(result.performingWell, 6, 350),
        needsImprovement: sanitizeStringArray(result.needsImprovement, 6, 350),
        betterAudiences: sanitizeStringArray(result.betterAudiences, 6, 350),
        contentChanges: sanitizeStringArray(result.contentChanges, 6, 350),
        budgetOptimization: sanitizeStringArray(result.budgetOptimization, 6, 350),
        nextCampaign: {
          title: sanitizeText(result.nextCampaign?.title, 160, 'Recommended Local Growth Campaign'),
          objective: sanitizeText(result.nextCampaign?.objective, 120, 'Increase Inquiries & Store Visits'),
          platform: sanitizeText(result.nextCampaign?.platform, 80, 'Instagram & WhatsApp'),
          estimatedBudget: sanitizeNumber(result.nextCampaign?.estimatedBudget, 0, 100000000, 3000),
          rationale: sanitizeText(result.nextCampaign?.rationale, 600),
          actionSteps: sanitizeStringArray(result.nextCampaign?.actionSteps, 6, 250),
        },
      });
    } catch (error) {
      handleApiError(res, error);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MARKETMATE AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MARKETMATE AI server:', err);
  process.exit(1);
});
