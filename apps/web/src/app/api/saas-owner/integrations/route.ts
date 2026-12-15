import { prisma } from "@/lib/db";
import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { decryptJson } from "@/lib/crypto";
import { PROVIDERS } from "@/lib/integrations";

export const GET = withOwner("integrations:read", async ({ request }) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const rows = await prisma.integration.findMany({
    where: status ? { status: status as "connected" } : {},
    orderBy: { updatedAt: "desc" },
    take: 300,
    include: { tenant: { select: { id: true, name: true, slug: true, status: true } } },
  });
  const integrations = rows.map((row) => {
    const def = PROVIDERS[row.provider as keyof typeof PROVIDERS];
    const config = decryptJson<Record<string, unknown>>(row.config);
    return {
      id: row.id,
      provider: row.provider,
      name: row.name,
      status: row.status,
      isActive: row.isActive,
      lastError: row.lastError,
      lastSyncAt: row.lastSyncAt,
      lastTestedAt: row.lastTestedAt,
      tenant: row.tenant,
      channel: def?.channel ?? null,
      // Secrets never leave the server; only which fields are populated.
      configured: def ? Object.fromEntries(def.fields.map((f) => [f.key, Boolean(config[f.key])])) : {},
      publicConfig: def
        ? Object.fromEntries(def.fields.filter((f) => f.type !== "password").map((f) => [f.key, config[f.key] ?? null]))
        : {},
    };
  });
  return json({
    integrations,
    totals: {
      total: integrations.length,
      connected: integrations.filter((i) => i.status === "connected").length,
      active: integrations.filter((i) => i.isActive).length,
      errored: integrations.filter((i) => i.status === "error").length,
    },
    catalogue: Object.entries(PROVIDERS).map(([key, def]) => ({ key, name: def.name, description: def.description, channel: def.channel ?? null })),
  });
});

export const dynamic = "force-dynamic";
