import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { getHealthHistory, runHealthChecks } from "@/lib/owner-health";
import { audit } from "@/lib/audit";

export const GET = withOwner("health:read", async () => {
  const current = await runHealthChecks();
  const history = await getHealthHistory(120);
  return json({ current, history });
});

export const POST = withOwner("health:run", async ({ owner }) => {
  const current = await runHealthChecks();
  await audit({ actorType: "owner", actorId: owner.id, action: "health.checks_run", entityType: "platform_health", metadata: { services: current.services.length } });
  return json({ current });
});

export const dynamic = "force-dynamic";
