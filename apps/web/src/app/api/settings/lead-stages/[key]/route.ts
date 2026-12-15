import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { isManagerial } from "@/lib/rbac";
import { ApiError, errorResponse, json } from "@/lib/http";

export async function PATCH(request: Request, { params }: { params: Promise<{ key: string }> }) {
  try {
    const user = await requireUser();
    if (!isManagerial(user)) throw new ApiError("Only workspace owners and administrators can manage lead stages", 403);
    const { key } = await params;
    const existing = await prisma.leadStageConfig.findUnique({ where: { tenantId_key: { tenantId: user.tenantId, key } } });
    if (!existing) return json({ error: "Lead stage not found" }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const stage = await prisma.leadStageConfig.update({
      where: { id: existing.id },
      data: {
        ...(body.label !== undefined ? { label: String(body.label).slice(0, 60) } : {}),
        ...(body.order !== undefined ? { order: Number(body.order) } : {}),
        ...(body.isClosed !== undefined ? { isClosed: Boolean(body.isClosed) } : {}),
        ...(body.isWon !== undefined ? { isWon: Boolean(body.isWon) } : {}),
        ...(body.isLost !== undefined ? { isLost: Boolean(body.isLost) } : {}),
      },
    });
    return json({ stage });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  try {
    const user = await requireUser();
    if (!isManagerial(user)) throw new ApiError("Only workspace owners and administrators can manage lead stages", 403);
    const { key } = await params;
    const existing = await prisma.leadStageConfig.findUnique({ where: { tenantId_key: { tenantId: user.tenantId, key } } });
    if (!existing) return json({ error: "Lead stage not found" }, { status: 404 });
    if (existing.isDefault) throw new ApiError("The default stage cannot be removed", 422);
    const inUse = await prisma.lead.count({ where: { tenantId: user.tenantId, leadStatus: key } });
    if (inUse > 0) throw new ApiError(`${inUse} lead(s) still use this stage. Move them first.`, 409);
    await prisma.leadStageConfig.delete({ where: { id: existing.id } });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
