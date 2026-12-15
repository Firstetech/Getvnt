import { prisma } from "@/lib/db";
import { consumeAiRequest } from "@/lib/entitlements";

export type AiProviderName = "openai" | "local";

export interface AiAnswer {
  answer: string;
  provider: AiProviderName;
  handover: boolean;
  sources: string[];
  tokens: number;
}

export interface AiConfigRow {
  enabled: boolean;
  businessName: string | null;
  businessProfile: string | null;
  instructions: string | null;
  tone: string;
  qualificationQuestions: unknown;
  qualificationCriteria: unknown;
  escalationRules: unknown;
  handoverEnabled: boolean;
  provider: string;
  model: string | null;
}

export async function getAiConfig(tenantId: string): Promise<AiConfigRow> {
  const row = await prisma.aiConfig.findUnique({ where: { tenantId } });
  return {
    enabled: row?.enabled ?? false,
    businessName: row?.businessName ?? null,
    businessProfile: row?.businessProfile ?? null,
    instructions: row?.instructions ?? null,
    tone: row?.tone ?? "professional",
    qualificationQuestions: row?.qualificationQuestions ?? [],
    qualificationCriteria: row?.qualificationCriteria ?? [],
    escalationRules: row?.escalationRules ?? [],
    handoverEnabled: row?.handoverEnabled ?? true,
    provider: row?.provider ?? "auto",
    model: row?.model ?? null,
  };
}

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

/**
 * Local, deterministic knowledge retrieval. It is deliberately conservative:
 * it only answers from approved documents and refuses when the match is weak.
 */
function localAnswer(question: string, docs: { title: string; content: string }[]): { answer: string; sources: string[]; score: number } {
  const q = new Set(tokens(question));
  if (!q.size) return { answer: "", sources: [], score: 0 };
  const scored = docs
    .map((doc) => {
      const docTokens = new Set(tokens(`${doc.title} ${doc.content}`));
      let overlap = 0;
      for (const t of q) if (docTokens.has(t)) overlap += 1;
      const normalized = overlap / Math.sqrt(docTokens.size || 1);
      return { doc, overlap, score: normalized + overlap * 0.15 };
    })
    .filter((s) => s.overlap > 0)
    .sort((a, b) => b.score - a.score);

  if (!scored.length || scored[0]!.score < 0.35) return { answer: "", sources: [], score: scored[0]?.score ?? 0 };
  const best = scored[0]!.doc;
  const sentences = best.content.split(/(?<=[.!?])\s+/).filter(Boolean);
  const relevant = sentences
    .map((s) => ({ s, hit: tokens(s).filter((t) => q.has(t)).length }))
    .sort((a, b) => b.hit - a.hit)
    .slice(0, 3)
    .map((x) => x.s);
  return {
    answer: relevant.join(" ") || best.content.slice(0, 500),
    sources: [best.title],
    score: scored[0]!.score,
  };
}

/** Blocks invented prices / policies that are not present in the approved knowledge base. */
export function guardAnswer(answer: string, knowledge: string, question: string): { ok: boolean; reason?: string } {
  const money = answer.match(/(?:[$€£₦]\s?\d[\d,.]*|\b\d[\d,.]*\s?(?:usd|eur|gbp|ngn|dollars?|naira)\b)/gi) ?? [];
  const kb = `${knowledge} ${question}`.toLowerCase();
  for (const amount of money) {
    const digits = amount.replace(/[^0-9.]/g, "");
    if (digits && !kb.includes(digits)) return { ok: false, reason: "invented_amount" };
  }
  const risky = /(guarantee|refund policy|cancel anytime|money[- ]back|legally binding)/i;
  const match = answer.match(risky);
  if (match && !kb.includes(match[0].toLowerCase())) return { ok: false, reason: "unsupported_policy" };
  return { ok: true };
}

const FALLBACK = "I don't have that information in our approved knowledge base, so I won't guess. I'm connecting you with a team member who can help.";

async function callOpenAi(system: string, user: string, model: string): Promise<{ text: string; tokens: number } | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const base = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 400,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { total_tokens?: number };
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return null;
    return { text, tokens: data.usage?.total_tokens ?? 0 };
  } catch {
    return null;
  }
}

export async function answerQuestion(tenantId: string, question: string, history: { role: "user" | "assistant"; content: string }[] = []): Promise<AiAnswer> {
  const config = await getAiConfig(tenantId);
  if (!config.enabled) {
    return { answer: "The AI employee is disabled for this workspace.", provider: "local", handover: true, sources: [], tokens: 0 };
  }
  const docs = await prisma.knowledgeDocument.findMany({ where: { tenantId, status: "active" }, take: 100 });
  const knowledge = docs.map((d) => `# ${d.title}\n${d.content}`).join("\n\n");
  const local = localAnswer(question, docs);

  const useOpenAi = process.env.OPENAI_API_KEY && config.provider !== "local";
  if (useOpenAi) {
    const system = [
      `You are the AI employee for ${config.businessName ?? "this business"}. Tone: ${config.tone}.`,
      config.businessProfile ? `Business profile: ${config.businessProfile}` : "",
      config.instructions ? `Instructions: ${config.instructions}` : "",
      "Answer ONLY using the approved knowledge base below.",
      "If the answer is not present, say you do not have that information and that you are connecting a human.",
      "Never invent prices, discounts, policies, guarantees or delivery promises.",
      "Keep answers concise.",
      `\nAPPROVED KNOWLEDGE BASE:\n${knowledge || "(empty)"}`,
    ]
      .filter(Boolean)
      .join("\n");
    const convo = history.map((m) => `${m.role}: ${m.content}`).join("\n");
    const response = await callOpenAi(system, `${convo ? convo + "\n" : ""}user: ${question}`, config.model || process.env.OPENAI_MODEL || "gpt-4o-mini");
    if (response) {
      const guard = guardAnswer(response.text, knowledge, question);
      if (guard.ok) {
        await consumeAiRequest(tenantId, response.tokens);
        return { answer: response.text, provider: "openai", handover: false, sources: docs.slice(0, 3).map((d) => d.title), tokens: response.tokens };
      }
      return { answer: FALLBACK, provider: "openai", handover: true, sources: [], tokens: response.tokens };
    }
  }

  if (local.answer) {
    const guard = guardAnswer(local.answer, knowledge, question);
    if (guard.ok) {
      await consumeAiRequest(tenantId, 0);
      return { answer: local.answer, provider: "local", handover: false, sources: local.sources, tokens: 0 };
    }
  }
  await consumeAiRequest(tenantId, 0);
  return { answer: FALLBACK, provider: "local", handover: true, sources: [], tokens: 0 };
}

/* -------------------------------------------------------------------------- */
/* Lead qualification                                                        */
/* -------------------------------------------------------------------------- */

export interface QualificationInput {
  fullName?: string;
  email?: string;
  company?: string | null;
  jobTitle?: string | null;
  phone?: string | null;
  source?: string | null;
  notes?: string | null;
  value?: number | null;
  message?: string | null;
}

export interface QualificationResult {
  score: number;
  category: "hot" | "warm" | "cold";
  reasons: string[];
  nextAction: string;
}

const SOURCE_WEIGHTS: Record<string, number> = {
  referral: 25,
  event: 18,
  website: 16,
  website_chat: 16,
  whatsapp: 14,
  linkedin: 12,
  api: 12,
  webhook: 10,
  email: 10,
  instagram: 8,
  facebook: 8,
  csv: 6,
  manual: 6,
  other: 2,
};

export function qualifyLead(input: QualificationInput): QualificationResult {
  const reasons: string[] = [];
  let score = 15;

  const source = (input.source ?? "manual").toLowerCase();
  const sourceWeight = SOURCE_WEIGHTS[source] ?? 5;
  score += sourceWeight;
  if (sourceWeight >= 16) reasons.push(`High-intent source (${source.replace("_", " ")})`);

  const title = (input.jobTitle ?? "").toLowerCase();
  if (/\b(ceo|cto|cfo|coo|founder|owner|president|partner|vp|vice president|director|head)\b/.test(title)) {
    score += 20;
    reasons.push("Senior decision maker");
  } else if (/\b(manager|lead|supervisor)\b/.test(title)) {
    score += 12;
    reasons.push("Manager-level contact");
  }

  if (input.company) {
    score += 8;
    reasons.push("Company identified");
  }
  if (input.phone) {
    score += 5;
    reasons.push("Phone number provided");
  }

  const intentText = `${input.message ?? ""} ${input.notes ?? ""}`.toLowerCase();
  if (/\b(pricing|price|quote|demo|buy|purchase|trial|sign up|contract)\b/.test(intentText)) {
    score += 12;
    reasons.push("Buying intent detected");
  }
  if (/\b(not interested|unsubscribe|stop|no thanks)\b/.test(intentText)) {
    score -= 30;
    reasons.push("Negative intent detected");
  }

  if (input.value && input.value > 0) {
    const valueScore = Math.min(20, Math.round(input.value / 1000));
    score += valueScore;
    reasons.push("Deal value provided");
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const category: "hot" | "warm" | "cold" = score >= 80 ? "hot" : score >= 50 ? "warm" : "cold";
  const nextAction =
    category === "hot" ? "Assign to a senior rep and respond within 15 minutes" : category === "warm" ? "Send a personalised follow-up within 24 hours" : "Add to nurture sequence";

  return { score, category, reasons, nextAction };
}

export function detectIntent(text: string): { intent: string; confidence: number } {
  const t = text.toLowerCase();
  const rules: [RegExp, string][] = [
    [/\b(price|pricing|cost|quote|how much)\b/, "pricing"],
    [/\b(demo|walkthrough|show me)\b/, "demo_request"],
    [/\b(buy|purchase|subscribe|sign up|get started)\b/, "purchase_intent"],
    [/\b(not working|bug|issue|problem|help)\b/, "support"],
    [/\b(unsubscribe|cancel|stop|remove me)\b/, "opt_out"],
    [/\b(refund|money back)\b/, "refund_request"],
    [/\b(human|agent|representative|call me)\b/, "human_handover"],
  ];
  for (const [re, intent] of rules) if (re.test(t)) return { intent, confidence: 0.8 };
  return { intent: "general", confidence: 0.4 };
}

export async function summarizeConversation(tenantId: string, messages: { senderType: string; content: string }[]): Promise<{ summary: string; provider: AiProviderName; tokens: number }> {
  if (!messages.length) return { summary: "No messages yet.", provider: "local", tokens: 0 };
  const config = await getAiConfig(tenantId);
  if (process.env.OPENAI_API_KEY && config.enabled) {
    const transcript = messages.map((m) => `${m.senderType}: ${m.content}`).join("\n");
    const response = await callOpenAi(
      "Summarise the conversation for a CRM record. Include the customer's goal, objections, commitments made, and the next step. Do not invent facts.",
      transcript,
      config.model || process.env.OPENAI_MODEL || "gpt-4o-mini",
    );
    if (response) {
      await consumeAiRequest(tenantId, response.tokens);
      return { summary: response.text, provider: "openai", tokens: response.tokens };
    }
  }
  const first = messages[0]!.content.slice(0, 200);
  const last = messages[messages.length - 1]!.content.slice(0, 200);
  const summary =
    messages.length <= 3
      ? messages.map((m) => `${m.senderType}: ${m.content.slice(0, 160)}`).join(" · ")
      : `${messages.length} messages. Opened with "${first}". Latest: "${last}".`;
  return { summary, provider: "local", tokens: 0 };
}
