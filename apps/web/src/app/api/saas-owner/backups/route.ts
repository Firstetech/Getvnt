import { json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { createBackup, listBackups } from "@/lib/backups";
import { audit } from "@/lib/audit";

export const GET = withOwner("backups:read", async () => {
  const jobs = await listBackups();
  return json({
    backups: jobs,
    storage: "Local server filesystem (.data/backups)",
    note: "Logical platform-configuration backup. Tenant CRM records are excluded; only aggregate counts are stored.",
  });
});

export const POST = withOwner("backups:write", async ({ owner, request }) => {
  const type = new URL(request.url).searchParams.get("type") === "scheduled" ? "scheduled" : "manual";
  const job = await createBackup(owner.id, type);
  await audit({ actorType: "owner", actorId: owner.id, action: "backup.created", entityType: "backup", entityId: job.id, metadata: { status: job.status, fileName: job.fileName } });
  return json({ backup: job }, { status: 201 });
});

export const dynamic = "force-dynamic";
