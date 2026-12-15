import { prisma } from "@/lib/db";
import { ApiError, json } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { deleteBackup, inspectBackup } from "@/lib/backups";
import { audit } from "@/lib/audit";

export const GET = withOwner<{ params: Promise<{ id: string }> }>("backups:read", async ({ ctx }) => {
  const { id } = await ctx.params;
  const job = await prisma.backupJob.findUnique({ where: { id } });
  if (!job || !job.fileName) throw new ApiError("Backup not found", 404);
  const inspection = await inspectBackup(job.fileName);
  return json({ job, inspection });
});

export const DELETE = withOwner<{ params: Promise<{ id: string }> }>("backups:write", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const job = await prisma.backupJob.findUnique({ where: { id } });
  if (!job || !job.fileName) throw new ApiError("Backup not found", 404);
  await deleteBackup(job.fileName);
  await audit({ actorType: "owner", actorId: owner.id, action: "backup.deleted", entityType: "backup", entityId: id, metadata: { fileName: job.fileName } });
  return json({ deleted: true });
});

export const dynamic = "force-dynamic";
