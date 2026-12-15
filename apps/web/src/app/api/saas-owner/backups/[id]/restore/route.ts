import { prisma } from "@/lib/db";
import { ApiError, json, readJson } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { restoreBackup } from "@/lib/backups";
import { audit } from "@/lib/audit";

export const POST = withOwner<{ params: Promise<{ id: string }> }>("backups:write", async ({ owner, request, ctx }) => {
  const { id } = await ctx.params;
  const job = await prisma.backupJob.findUnique({ where: { id } });
  if (!job || !job.fileName) throw new ApiError("Backup not found", 404);
  const body = await readJson<Record<string, unknown>>(request).catch(() => ({} as Record<string, unknown>));
  const result = await restoreBackup(job.fileName, String(body.confirmation ?? ""));
  await audit({ actorType: "owner", actorId: owner.id, action: "backup.restored", entityType: "backup", entityId: id, metadata: { fileName: job.fileName, restored: result.restored } });
  return json({ result });
});

export const dynamic = "force-dynamic";
