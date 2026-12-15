import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { oneOf, optionalStr, str } from "@/lib/validation";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "ai", "write");
    const { id } = await params;
    const existing = await prisma.knowledgeDocument.findFirst({ where: { id, tenantId: user.tenantId } });
    if (!existing) return json({ error: "Document not found" }, { status: 404 });
    const body = await readJson<Record<string, unknown>>(request);
    const document = await prisma.knowledgeDocument.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: str(body.title, "Title", { min: 1, max: 200 }) } : {}),
        ...(body.content !== undefined ? { content: str(body.content, "Content", { min: 1, max: 20000 }) } : {}),
        ...(body.status !== undefined ? { status: oneOf(body.status, ["active", "draft", "archived"] as const, "status") } : {}),
        ...(body.sourceType !== undefined ? { sourceType: optionalStr(body.sourceType, 40) ?? "manual" } : {}),
      },
    });
    return json({ document });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    requirePermission(user, "ai", "delete");
    const { id } = await params;
    const result = await prisma.knowledgeDocument.deleteMany({ where: { id, tenantId: user.tenantId } });
    if (!result.count) return json({ error: "Document not found" }, { status: 404 });
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
