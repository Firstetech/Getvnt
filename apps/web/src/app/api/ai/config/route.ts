import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { getAiConfig } from "@/lib/ai";
import { entitlementsFromPlan, periodKey, requireFeature } from "@/lib/entitlements";
import { audit } from "@/lib/audit";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "ai", "read");
    const [config, tenant, docs, usage] = await Promise.all([
      getAiConfig(user.tenantId),
      prisma.tenant.findUnique({ where: { id: user.tenantId }, include: { plan: true } }),
      prisma.knowledgeDocument.count({ where: { tenantId: user.tenantId, status: "active" } }),
      prisma.aiUsage.findUnique({ where: { tenantId_period: { tenantId: user.tenantId, period: periodKey() } } }),
    ]);
    const entitlements = entitlementsFromPlan(tenant?.plan);
    return json({
      config,
      providerConfigured: Boolean(process.env.OPENAI_API_KEY),
      providerName: process.env.OPENAI_API_KEY ? "openai" : "local",
      knowledgeCount: docs,
      usage: { requests: usage?.requests ?? 0, tokens: usage?.tokens ?? 0, limit: tenant?.plan?.maxAiRequests ?? 0, period: periodKey() },
      planAllowsAi: entitlements.ai,
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "ai", "write");
    const body = await readJson<Record<string, unknown>>(request);
    if (body.enabled === true) await requireFeature(user.tenantId, "ai");
    if (body.provider !== undefined && !["auto", "local"].includes(String(body.provider))) {
      return json({ error: "AI provider must be configured server-side; choose auto or local." }, { status: 422 });
    }
    const config = await prisma.aiConfig.upsert({
      where: { tenantId: user.tenantId },
      create: {
        tenantId: user.tenantId,
        enabled: body.enabled !== false,
        businessName: body.businessName ? String(body.businessName).slice(0, 160) : null,
        businessProfile: body.businessProfile ? String(body.businessProfile).slice(0, 5000) : null,
        instructions: body.instructions ? String(body.instructions).slice(0, 5000) : null,
        tone: body.tone ? String(body.tone).slice(0, 40) : "professional",
        qualificationQuestions: (body.qualificationQuestions ?? []) as Prisma.InputJsonValue,
        qualificationCriteria: (body.qualificationCriteria ?? []) as Prisma.InputJsonValue,
        escalationRules: (body.escalationRules ?? []) as Prisma.InputJsonValue,
        handoverEnabled: body.handoverEnabled !== false,
        provider: body.provider ? String(body.provider) : "auto",
        model: body.model ? String(body.model).slice(0, 80) : null,
      },
      update: {
        ...(body.enabled !== undefined ? { enabled: Boolean(body.enabled) } : {}),
        ...(body.businessName !== undefined ? { businessName: body.businessName ? String(body.businessName).slice(0, 160) : null } : {}),
        ...(body.businessProfile !== undefined ? { businessProfile: body.businessProfile ? String(body.businessProfile).slice(0, 5000) : null } : {}),
        ...(body.instructions !== undefined ? { instructions: body.instructions ? String(body.instructions).slice(0, 5000) : null } : {}),
        ...(body.tone !== undefined ? { tone: String(body.tone).slice(0, 40) } : {}),
        ...(body.qualificationQuestions !== undefined ? { qualificationQuestions: body.qualificationQuestions as Prisma.InputJsonValue } : {}),
        ...(body.qualificationCriteria !== undefined ? { qualificationCriteria: body.qualificationCriteria as Prisma.InputJsonValue } : {}),
        ...(body.escalationRules !== undefined ? { escalationRules: body.escalationRules as Prisma.InputJsonValue } : {}),
        ...(body.handoverEnabled !== undefined ? { handoverEnabled: Boolean(body.handoverEnabled) } : {}),
        ...(body.provider !== undefined ? { provider: String(body.provider) } : {}),
        ...(body.model !== undefined ? { model: body.model ? String(body.model).slice(0, 80) : null } : {}),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "ai.config_updated", entityType: "ai_config", entityId: config.id, metadata: { enabled: config.enabled } });
    return json({ config: await getAiConfig(user.tenantId) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
