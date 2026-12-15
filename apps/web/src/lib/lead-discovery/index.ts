/**
 * GETVNT Free Lead Discovery Engine
 * 
 * Uses SearXNG for search + Crawl4AI for extraction + OpenRouter/Ollama for AI qualification
 * Falls back to rule-based qualification when AI unavailable.
 */

// OpenRouter API key (set in .env.local or environment)
export const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "";
export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

// Core types
export interface DiscoveryCriteria {
  industry: string;
  country: string;
  city?: string;
  keywords: string[];
  maxProspects: number;
  additionalCriteria?: string;
}

export interface SearchQuery {
  query: string;
  engine?: 'general' | 'business';
  numResults?: number;
}

export interface SearchResult {
  url: string;
  title: string;
  snippet: string;
  engine: string;
  score?: number;
}

export interface ExtractedProspect {
  businessName: string;
  website?: string;
  description: string;
  industry: string;
  email?: string;
  phone?: string;
  location?: string;
  contactPage?: string;
  socialLinks?: Record<string, string>;
  servicesOffered?: string[];
  sourceUrl: string;
  extractedAt: Date;
  confidence?: number;
}

export interface QualifiedProspect extends ExtractedProspect {
  qualification: {
    score: number; // 0-100
    category: 'hot' | 'warm' | 'cold';
    matchesICP: boolean;
    reasons: string[];
    aiExplanation?: string;
  };
  duplicateOf?: string; // existing lead ID if duplicate
}

export interface DiscoveryCampaign {
  id: string;
  tenantId: string;
  name: string;
  criteria: DiscoveryCriteria;
  status: 'pending' | 'searching' | 'extracting' | 'qualifying' | 'completed' | 'failed' | 'cancelled';
  progress: {
    searchQueries: number;
    resultsFound: number;
    urlsQueued: number;
    extracted: number;
    qualified: number;
    imported: number;
    errors: number;
  };
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  error?: string;
}

export interface JobData {
  campaignId: string;
  tenantId: string;
  type: 'search' | 'extract' | 'qualify' | 'import';
  payload: unknown;
  attempts: number;
  maxAttempts: number;
}

// SearXNG Client
export class SearXNGClient {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string = process.env.SEARXNG_URL || 'http://localhost:8888', timeout: number = 10000) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  async search(query: string, options: { 
    categories?: string[]; 
    language?: string; 
    numResults?: number;
    safesearch?: number;
  } = {}): Promise<SearchResult[]> {
    const params = new URLSearchParams({
      q: query,
      format: 'json',
      categories: (options.categories || ['general']).join(','),
      language: options.language || 'en',
      safesearch: String(options.safesearch ?? 1),
    });

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/search?${params}`, {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'GETVNT-LeadDiscovery/1.0',
        },
      });

      if (!response.ok) {
        throw new Error(`SearXNG search failed: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      return (data.results || []).slice(0, options.numResults || 20).map((r: any) => ({
        url: r.url,
        title: r.title,
        snippet: r.content || r.snippet || '',
        engine: r.engine || 'unknown',
        score: r.score,
      }));
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`SearXNG search timeout after ${this.timeout}ms`);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/`, { 
        method: 'HEAD',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

// Crawl4AI Client
export class Crawl4AIClient {
  private baseUrl: string;
  private timeout: number;

  constructor(baseUrl: string = process.env.CRAWL4AI_URL || 'http://localhost:11235', timeout: number = 60000) {
    this.baseUrl = baseUrl;
    this.timeout = timeout;
  }

  async extract(url: string, options: {
    extractSchema?: Record<string, unknown>;
    waitFor?: string;
    cssSelector?: string;
    excludeTags?: string[];
    wordCountThreshold?: number;
  } = {}): Promise<ExtractedProspect | null> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(`${this.baseUrl}/crawl`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          url,
          extraction_method: 'llm' as const,
          extraction_schema: options.extractSchema || this.getDefaultSchema(),
          wait_for: options.waitFor,
          css_selector: options.cssSelector,
          excluded_tags: options.excludeTags || ['nav', 'footer', 'script', 'style', 'aside', 'header'],
          word_count_threshold: options.wordCountThreshold || 50,
          bypass_cache: false,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(`Crawl4AI extraction failed: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      
      if (!data.success || !data.extracted_content) {
        return null;
      }

      const extracted = typeof data.extracted_content === 'string' 
        ? JSON.parse(data.extracted_content) 
        : data.extracted_content;

      return {
        businessName: extracted.business_name || extracted.name || '',
        website: this.normalizeUrl(extracted.website || url),
        description: extracted.description || extracted.summary || '',
        industry: extracted.industry || extracted.category || '',
        email: extracted.email || extracted.contact_email,
        phone: extracted.phone || extracted.contact_phone,
        location: extracted.location || extracted.address,
        contactPage: extracted.contact_page || extracted.contact_url,
        socialLinks: extracted.social_links || extracted.social_media,
        servicesOffered: extracted.services_offered || extracted.services,
        sourceUrl: url,
        extractedAt: new Date(),
        confidence: extracted.confidence || 0.7,
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Crawl4AI extraction timeout after ${this.timeout}ms`);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private getDefaultSchema(): Record<string, unknown> {
    return {
      type: 'object',
      properties: {
        business_name: { type: 'string' },
        website: { type: 'string' },
        description: { type: 'string' },
        industry: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string' },
        location: { type: 'string' },
        contact_page: { type: 'string' },
        social_links: { type: 'object', additionalProperties: { type: 'string' } },
        services_offered: { type: 'array', items: { type: 'string' } },
        confidence: { type: 'number' },
      },
      required: ['business_name'],
    };
  }

  private normalizeUrl(url: string): string {
    try {
      const u = new URL(url);
      return `${u.protocol}//${u.hostname}`;
    } catch {
      return url;
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, { 
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

// Ollama Client (optional)
export class OllamaClient {
  private baseUrl: string;
  private model: string;
  private timeout: number;
  private enabled: boolean;

  constructor(
    baseUrl: string = process.env.OLLAMA_URL || 'http://localhost:11434',
    model: string = 'llama3.1:8b',
    timeout: number = 30000
  ) {
    this.baseUrl = baseUrl;
    this.model = model;
    this.timeout = timeout;
    this.enabled = process.env.OLLAMA_ENABLED === 'true';
  }

  async isAvailable(): Promise<boolean> {
    if (!this.enabled) return false;
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, { 
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return false;
      const data = await response.json();
      return data.models?.some((m: any) => m.name.includes(this.model.split(':')[0])) ?? false;
    } catch {
      return false;
    }
  }

  async qualifyProspect(prospect: ExtractedProspect, icpCriteria: string): Promise<{
    score: number;
    category: 'hot' | 'warm' | 'cold';
    matchesICP: boolean;
    reasons: string[];
    explanation: string;
  } | null> {
    if (!this.enabled || !(await this.isAvailable())) {
      return null;
    }

    const prompt = this.buildQualificationPrompt(prospect, icpCriteria);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          prompt,
          stream: false,
          format: 'json',
          options: { temperature: 0.1, num_predict: 500 },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Ollama request failed: ${response.status}`);
      }

      const data = await response.json();
      const result = JSON.parse(data.response);
      return result;
    } catch (error) {
      console.warn('Ollama qualification failed, falling back to rule-based:', error);
      return null;
    }
  }

  private buildQualificationPrompt(prospect: ExtractedProspect, icpCriteria: string): string {
    return `You are a B2B lead qualification expert. Analyze this prospect against the ICP criteria and return a JSON object.

ICP Criteria: ${icpCriteria}

Prospect Data:
- Business Name: ${prospect.businessName}
- Website: ${prospect.website}
- Description: ${prospect.description}
- Industry: ${prospect.industry}
- Location: ${prospect.location}
- Email: ${prospect.email || 'Not found'}
- Phone: ${prospect.phone || 'Not found'}
- Services: ${prospect.servicesOffered?.join(', ') || 'Not specified'}

Return ONLY this JSON schema:
{
  "score": number (0-100),
  "category": "hot" | "warm" | "cold",
  "matchesICP": boolean,
  "reasons": string[],
  "explanation": string
}

Scoring guidelines:
- 80-100: Hot - Strong ICP match, clear buying signals
- 50-79: Warm - Partial match, needs nurturing
- 0-49: Cold - Poor match, low priority`;
  }
}

// Rule-based qualification (fallback when Ollama unavailable)
export function ruleBasedQualification(
  prospect: ExtractedProspect, 
  criteria: DiscoveryCriteria
): { score: number; category: 'hot' | 'warm' | 'cold'; matchesICP: boolean; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  // Industry match
  if (prospect.industry && criteria.industry.toLowerCase().includes(prospect.industry.toLowerCase())) {
    score += 25;
    reasons.push(`Industry matches: ${prospect.industry}`);
  } else if (prospect.industry) {
    score += 10;
    reasons.push(`Industry related: ${prospect.industry}`);
  }

  // Location match
  if (prospect.location) {
    const loc = prospect.location.toLowerCase();
    if (criteria.city && loc.includes(criteria.city.toLowerCase())) {
      score += 20;
      reasons.push(`City matches: ${criteria.city}`);
    } else if (loc.includes(criteria.country.toLowerCase())) {
      score += 10;
      reasons.push(`Country matches: ${criteria.country}`);
    }
  }

  // Contact info availability
  if (prospect.email) {
    score += 15;
    reasons.push('Business email found');
  }
  if (prospect.phone) {
    score += 10;
    reasons.push('Phone number found');
  }
  if (prospect.contactPage) {
    score += 10;
    reasons.push('Contact page identified');
  }

  // Services/keywords match
  if (prospect.servicesOffered && criteria.keywords.length > 0) {
    const matches = prospect.servicesOffered.filter(s => 
      criteria.keywords.some(k => s.toLowerCase().includes(k.toLowerCase()))
    ).length;
    if (matches > 0) {
      score += Math.min(matches * 5, 20);
      reasons.push(`${matches} service keywords match`);
    }
  }

  // Description quality
  if (prospect.description && prospect.description.length > 100) {
    score += 10;
    reasons.push('Detailed business description');
  }

  const category = score >= 70 ? 'hot' : score >= 40 ? 'warm' : 'cold';
  const matchesICP = score >= 50;

  return { score: Math.min(score, 100), category, matchesICP, reasons };
}

// Query generation
export function generateSearchQueries(criteria: DiscoveryCriteria): string[] {
  const queries: string[] = [];
  const { industry, country, city, keywords, additionalCriteria } = criteria;

  // Base industry + location queries
  if (city) {
    queries.push(`${industry} companies in ${city}, ${country}`);
    queries.push(`${industry} businesses ${city} ${country}`);
  } else {
    queries.push(`${industry} companies in ${country}`);
    queries.push(`${industry} businesses ${country}`);
  }

  // Keyword-enhanced queries
  for (const keyword of keywords.slice(0, 3)) {
    if (city) {
      queries.push(`${keyword} ${industry} ${city} ${country}`);
    } else {
      queries.push(`${keyword} ${industry} ${country}`);
    }
  }

  // Business directory queries
  queries.push(`${industry} directory ${country}`);
  queries.push(`${industry} suppliers ${country}`);
  queries.push(`${industry} services ${country}`);

  // LinkedIn-style queries (if SearXNG has LinkedIn engine)
  queries.push(`site:linkedin.com ${industry} ${country}`);
  queries.push(`site:crunchbase.com ${industry} ${country}`);

  // Additional criteria
  if (additionalCriteria) {
    queries.push(`${industry} ${additionalCriteria} ${country}`);
  }

  return [...new Set(queries)]; // deduplicate
}

// URL normalization and filtering
export function normalizeAndFilterUrls(
  results: SearchResult[],
  options: {
    allowedDomains?: string[];
    blockedDomains?: string[];
    requireBusinessTld?: boolean;
  } = {}
): string[] {
  const { allowedDomains, blockedDomains = [], requireBusinessTld = true } = options;
  
  const blockedPatterns = [
    ...blockedDomains,
    'linkedin.com', // Requires auth
    'facebook.com',
    'instagram.com',
    'twitter.com',
    'youtube.com',
    'wikipedia.org',
    'google.com',
    'bing.com',
    'yahoo.com',
    'duckduckgo.com',
    'amazon.com',
    'ebay.com',
    'craigslist.org',
    'yelp.com',
    'angie.com',
    'homeadvisor.com',
    'thumbtack.com',
  ];

  const businessTlds = ['.com', '.co', '.io', '.ai', '.net', '.org', '.biz', '.co.uk', '.de', '.fr', '.ca', '.au'];

  const seen = new Set<string>();
  const urls: string[] = [];

  for (const result of results) {
    try {
      const url = new URL(result.url);
      const hostname = url.hostname.replace(/^www\./, '');
      
      // Skip blocked domains
      if (blockedPatterns.some(b => hostname.includes(b))) continue;

      // Check allowed domains if specified
      if (allowedDomains && allowedDomains.length > 0) {
        if (!allowedDomains.some(a => hostname.includes(a))) continue;
      }

      // Require business TLD
      if (requireBusinessTld && !businessTlds.some(tld => hostname.endsWith(tld))) continue;

      // Normalize to base domain
      const normalized = `${url.protocol}//${hostname}`;
      
      if (!seen.has(normalized)) {
        seen.add(normalized);
        urls.push(normalized);
      }
    } catch {
      // Invalid URL, skip
    }
  }

  return urls;
}

// Duplicate detection
export function generateDedupeHash(prospect: ExtractedProspect): string {
  const parts = [
    prospect.businessName.toLowerCase().replace(/[^a-z0-9]/g, ''),
    prospect.website?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? '',
    prospect.email?.toLowerCase() ?? '',
    prospect.phone?.replace(/[^0-9]/g, '') ?? '',
  ].filter(Boolean);
  
  return parts.join('|');
}

// OpenRouter API Client for AI qualification
export class OpenRouterClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey: string = OPENROUTER_API_KEY, baseUrl: string = OPENROUTER_BASE_URL) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
  }

  async qualifyProspect(
    prospect: ExtractedProspect,
    criteria: DiscoveryCriteria
  ): Promise<{ score: number; category: 'hot' | 'warm' | 'cold'; matchesICP: boolean; reasons: string[]; explanation?: string } | null> {
    if (!this.apiKey) return null;

    const prompt = `You are qualifying a business prospect for a lead discovery campaign.

Campaign criteria:
- Industry: ${criteria.industry}
- Country: ${criteria.country}
- City: ${criteria.city || 'any'}
- Keywords: ${criteria.keywords.join(', ')}

Prospect details:
- Business Name: ${prospect.businessName}
- Website: ${prospect.website || 'not found'}
- Email: ${prospect.email || 'not found'}
- Phone: ${prospect.phone || 'not found'}
- Location: ${prospect.location || 'unknown'}
- Industry: ${prospect.industry || 'unknown'}
- Description: ${prospect.description?.substring(0, 500) || 'not available'}

Score 0-100 based on how well this prospect matches the campaign criteria.
Return a JSON object with: score (0-100), category ('hot', 'warm', 'cold'), matchesICP (boolean), reasons (array of strings), explanation (why this score)`;

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://getvnt.com',
          'X-Title': 'GETVNT Lead Discovery',
        },
        body: JSON.stringify({
          model: process.env.OPENROUTER_MODEL || 'meta/llama-3.1-8b-instruct:free',
          messages: [
            { role: 'system', content: 'You are a lead qualification expert. Return only valid JSON.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.1,
          max_tokens: 500,
          response_format: { type: 'json_object' }
        }),
      });

      if (!response.ok) return null;
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) return null;

      const parsed = JSON.parse(content);
      return {
        score: Math.max(0, Math.min(100, parsed.score || 0)),
        category: ['hot', 'warm', 'cold'].includes(parsed.category) ? parsed.category : 'cold',
        matchesICP: parsed.matchesICP ?? false,
        reasons: Array.isArray(parsed.reasons) ? parsed.reasons : [],
        explanation: parsed.explanation
      };
    } catch {
      return null;
    }
  }
}

// AI-powered qualification using OpenRouter (falls back to rule-based)
export async function aiQualification(
  prospect: ExtractedProspect,
  criteria: DiscoveryCriteria
): Promise<{ score: number; category: 'hot' | 'warm' | 'cold'; matchesICP: boolean; reasons: string[] }> {
  // Try OpenRouter first
  if (OPENROUTER_API_KEY) {
    const client = new OpenRouterClient();
    const result = await client.qualifyProspect(prospect, criteria);
    if (result) {
      return result;
    }
  }
  // Fall back to rule-based
  return ruleBasedQualification(prospect, criteria);
}

// Export all
export const leadDiscovery = {
  SearXNGClient,
  Crawl4AIClient,
  OllamaClient,
  OpenRouterClient,
  ruleBasedQualification,
  aiQualification,
  generateSearchQueries,
  normalizeAndFilterUrls,
  generateDedupeHash,
};