import { readFileSync } from "node:fs";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { backupPath } from "@/lib/backups";
import { audit } from "@/lib/audit";

export const GET = withOwner<{ params: Promise<{ id: string }> }>("backups:read", async ({ owner, ctx }) => {
  const { id } = await ctx.params;
  const job = await prisma.backupJob.findUnique({ where: { id } });
  if (!job || !job.fileName) throw new ApiError("Backup not found", 404);
  const file = readFileSync(backupPath(job.fileName));
  await audit({ actorType: "owner", actorId: owner.id, action: "backup.downloaded", entityType: "backup", entityId: id, metadata: { fileName: job.fileName } });
  return new Response(file, {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${job.fileName}"`,
    },
  });
});

export const dynamic = "force-dynamic";
