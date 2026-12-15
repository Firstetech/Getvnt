import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { oneOf, str } from "@/lib/validation";
import { audit } from "@/lib/audit";

export async function GET() {
  try {
    const user = await requireUser();
    requirePermission(user, "ai", "read");
    const documents = await prisma.knowledgeDocument.findMany({ where: { tenantId: user.tenantId }, orderBy: { updatedAt: "desc" } });
    return json({ documents });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "ai", "write");
    const body = await readJson<Record<string, unknown>>(request);
    const title = str(body.title, "Title", { min: 1, max: 200 });
    const content = str(body.content, "Content", { min: 1, max: 20000 });
    const document = await prisma.knowledgeDocument.create({
      data: {
        tenantId: user.tenantId,
        title,
        content,
        sourceType: body.sourceType ? String(body.sourceType).slice(0, 40) : "manual",
        status: oneOf(body.status, ["active", "draft", "archived"] as const, "status", "active"),
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "ai.knowledge_created", entityType: "knowledge_document", entityId: document.id });
    return json({ document }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
