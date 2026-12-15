import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { errorResponse, json, parsePagination, readJson, getClientIp } from "@/lib/http";
import { dateOrNull, oneOf, optionalStr, str } from "@/lib/validation";
import { dispatchAutomation } from "@/lib/automation/dispatch";
import { audit } from "@/lib/audit";

const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
const STATUSES = ["open", "in_progress", "completed", "cancelled"] as const;

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "tasks", "read");
    const url = new URL(request.url);
    const { skip, take, page, pageSize } = parsePagination(url, { page: 1, pageSize: 50, max: 200 });
    const status = url.searchParams.get("status");
    const assigneeId = url.searchParams.get("assigneeId");
    const leadId = url.searchParams.get("leadId");
    const dealId = url.searchParams.get("dealId");
    const overdue = url.searchParams.get("overdue") === "true";
    const where: Prisma.TaskWhereInput = {
      tenantId: user.tenantId,
      ...(status ? { status: status as Prisma.TaskWhereInput["status"] } : {}),
      ...(assigneeId ? { assigneeId } : {}),
      ...(leadId ? { relatedLeadId: leadId } : {}),
      ...(dealId ? { relatedDealId: dealId } : {}),
      ...(overdue ? { status: { in: ["open", "in_progress"] }, dueDate: { lt: new Date() } } : {}),
    };
    const [tasks, total] = await Promise.all([
      prisma.task.findMany({
        where,
        skip,
        take,
        orderBy: [{ status: "asc" }, { dueDate: "asc" }, { createdAt: "desc" }],
        include: {
          assignee: { select: { id: true, firstName: true, lastName: true } },
          lead: { select: { id: true, fullName: true } },
          deal: { select: { id: true, name: true } },
          contact: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.task.count({ where }),
    ]);
    return json({ tasks, total, page, pageSize });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    requirePermission(user, "tasks", "write");
    const body = await readJson<Record<string, unknown>>(request);
    const assigneeId = body.assigneeId ? String(body.assigneeId) : user.id;
    if (assigneeId !== user.id) {
      const assignee = await prisma.user.findFirst({ where: { id: assigneeId, tenantId: user.tenantId }, select: { id: true } });
      if (!assignee) return json({ error: "Assignee not found in this workspace" }, { status: 404 });
    }
    if (body.relatedLeadId) {
      const lead = await prisma.lead.findFirst({ where: { id: String(body.relatedLeadId), tenantId: user.tenantId }, select: { id: true } });
      if (!lead) return json({ error: "Lead not found in this workspace" }, { status: 404 });
    }
    const task = await prisma.task.create({
      data: {
        tenantId: user.tenantId,
        title: str(body.title, "Task title", { min: 1, max: 200 }),
        description: optionalStr(body.description, 5000),
        dueDate: dateOrNull(body.dueDate, "dueDate"),
        reminderAt: dateOrNull(body.reminderAt, "reminderAt"),
        priority: oneOf(body.priority, PRIORITIES, "priority", "medium"),
        status: oneOf(body.status, STATUSES, "status", "open"),
        assigneeId,
        relatedLeadId: body.relatedLeadId ? String(body.relatedLeadId) : null,
        relatedContactId: body.relatedContactId ? String(body.relatedContactId) : null,
        relatedDealId: body.relatedDealId ? String(body.relatedDealId) : null,
      },
    });
    await audit({ tenantId: user.tenantId, actorId: user.id, action: "task.created", entityType: "task", entityId: task.id, ip: getClientIp(request) });
    await dispatchAutomation({
      tenantId: user.tenantId,
      event: "task.created",
      entityType: "task",
      entityId: task.id,
      dedupeKey: `created-${task.id}`,
      payload: { task: { ...task, dueDate: task.dueDate?.toISOString() ?? null } },
    });
    return json({ task }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
