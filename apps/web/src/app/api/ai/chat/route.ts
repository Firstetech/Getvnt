import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, readJson } from "@/lib/http";
import { str } from "@/lib/validation";
import { answerQuestion } from "@/lib/ai";
import { addMessage } from "@/lib/crm/conversations";
import { requireFeature } from "@/lib/entitlements";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "ai", "write");
    await requireFeature(user.tenantId, "ai");
    const body = await readJson<Record<string, unknown>>(request);
    const question = str(body.question ?? body.message, "Question", { min: 1, max: 4000 });
    const history = Array.isArray(body.history)
      ? (body.history as { role: "user" | "assistant"; content: string }[]).slice(-12).map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) }))
      : [];

    const answer = await answerQuestion(user.tenantId, question, history);

    if (body.conversationId) {
      const conversation = await prisma.conversation.findFirst({ where: { id: String(body.conversationId), tenantId: user.tenantId } });
      if (conversation) {
        await addMessage(user.tenantId, conversation.id, { direction: "outgoing", senderType: "ai", content: answer.answer });
        if (answer.handover) {
          await prisma.conversation.update({ where: { id: conversation.id }, data: { status: "pending", aiHandled: false } });
        }
      }
    }

    return json(answer);
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
