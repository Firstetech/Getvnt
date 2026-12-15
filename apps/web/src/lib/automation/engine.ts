import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { qualifyLead } from "@/lib/ai";
import { dispatchTenantWebhook, sendEmail, sendOnChannel } from "@/lib/integrations";

export type AutomationEvent =
  | "lead.created"
  | "lead.updated"
  | "lead.status_changed"
  | "lead.score_changed"
  | "lead.duplicate"
  | "deal.created"
  | "deal.stage_changed"
  | "deal.won"
  | "deal.lost"
  | "task.created"
  | "task.completed"
  | "task.overdue"
  | "conversation.message_received"
  | "conversation.handover"
  | "lead.inactive"
  | "schedule.daily";

export interface EmitInput {
  tenantId: string;
  event: AutomationEvent | string;
  entityType: string;
  entityId?: string | null;
  payload?: Record<string, unknown>;
  dedupeKey?: string;
}

export interface ActionResult {
  ok: boolean;
  skipped?: boolean;
  message: string;
  data?: Record<string, unknown>;
}

/* ----------------------------- conditions -------------------------------- */

type Condition = { field: string; op?: string; value?: unknown };

function readPath(source: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[key];
    return undefined;
  }, source);
}

function matchesCondition(payload: Record<string, unknown>, cond: Condition): boolean {
  const actual = readPath(payload, cond.field);
  const op = cond.op ?? "eq";
  const expected = cond.value;
  switch (op) {
    case "eq":
      return actual === expected;
    case "neq":
      return actual !== expected;
    case "gt":
      return Number(actual) > Number(expected);
    case "gte":
      return Number(actual) >= Number(expected);
    case "lt":
      return Number(actual) < Number(expected);
    case "lte":
      return Number(actual) <= Number(expected);
    case "contains":
      return String(actual ?? "").toLowerCase().includes(String(expected ?? "").toLowerCase());
    case "in":
      return Array.isArray(expected) && expected.includes(actual);
    case "exists":
      return actual !== undefined && actual !== null && actual !== "";
    default:
      return false;
  }
}

export function evaluateConditions(conditions: unknown, payload: Record<string, unknown>): boolean {
  if (!conditions || typeof conditions !== "object") return true;
  const raw = conditions as Record<string, unknown>;
  const list: Condition[] = Array.isArray(raw.all)
    ? (raw.all as Condition[])
    : Array.isArray(raw.any)
      ? (raw.any as Condition[])
      : Object.entries(raw)
          .filter(([k]) => !["delaySeconds", "delayMinutes", "timezone", "runAt"].includes(k))
          .map(([field, value]) =>
            value && typeof value === "object" && !Array.isArray(value)
              ? ({ field, ...(value as Record<string, unknown>) } as Condition)
              : { field, op: "eq", value },
          );
  if (!list.length) return true;
  const results = list.map((c) => matchesCondition(payload, c));
  return Array.isArray(raw.any) ? results.some(Boolean) : results.every(Boolean);
}

function render(value: string, payload: Record<string, unknown>): string {
  return value.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path: string) => {
    const found = readPath(payload, path);
    return found === undefined || found === null ? "" : String(found);
  });
}

/* ------------------------------- emitting -------------------------------- */

export async function emitEvent(input: EmitInput): Promise<{ runIds: string[]; matched: number }> {
  const payload = input.payload ?? {};
  const automations = await prisma.automation.findMany({
    where: { tenantId: input.tenantId, isActive: true, isPaused: false, trigger: input.event },
  });

  const runIds: string[] = [];
  for (const automation of automations) {
    if (!evaluateConditions(automation.conditions, payload)) continue;
    const cond = (automation.conditions ?? {}) as Record<string, unknown>;
    const delaySeconds = Number(cond.delaySeconds ?? 0) || Number(cond.delayMinutes ?? 0) * 60;
    const bucket = input.dedupeKey ?? (input.entityId ? `${Math.floor(Date.now() / 60_000)}` : `${Date.now()}`);
    const idempotencyKey = `${automation.id}:${input.event}:${input.entityId ?? "none"}:${bucket}`;
    try {
      const run = await prisma.automationRun.create({
        data: {
          tenantId: input.tenantId,
          automationId: automation.id,
          status: "pending",
          triggerEvent: input.event,
          entityType: input.entityType,
          entityId: input.entityId ?? null,
          idempotencyKey,
          maxAttempts: automation.maxRetries,
          scheduledFor: new Date(Date.now() + delaySeconds * 1000),
          context: payload as Prisma.InputJsonValue,
        },
      });
      runIds.push(run.id);
    } catch (err) {
      if ((err as { code?: string }).code !== "P2002") throw err;
      // Duplicate execution prevented by the unique idempotency key.
    }
  }
  return { runIds, matched: automations.length };
}

/** Cancels pending follow-up runs once the customer responds or converts. */
export async function cancelPendingFollowUps(tenantId: string, entityId: string, reason: string): Promise<number> {
  const runs = await prisma.automationRun.findMany({
    where: {
      tenantId,
      entityId,
      status: { in: ["pending", "running"] },
      automation: { templateKey: { in: ["follow_up_sequence", "first_response", "missed_follow_up", "inactivity_reengagement"] } },
    },
  });
  if (!runs.length) return 0;
  await prisma.automationRun.updateMany({
    where: { id: { in: runs.map((r) => r.id) } },
    data: { status: "cancelled", error: reason, finishedAt: new Date() },
  });
  return runs.length;
}

/* ------------------------------- processing ------------------------------ */

const retryable = (message: string) => /timeout|ECONN|ENOTFOUND|rate limit|429|502|503|504|temporar/i.test(message);

export async function processRun(runId: string): Promise<{ status: string; error?: string }> {
  const run = await prisma.automationRun.findUnique({ where: { id: runId }, include: { automation: true } });
  if (!run) return { status: "missing" };
  if (["completed", "cancelled", "skipped"].includes(run.status)) return { status: run.status };
  if (run.scheduledFor.getTime() > Date.now()) return { status: "not_due" };

  const payload = (run.context ?? {}) as Record<string, unknown>;
  const attempts = run.attempts + 1;
  await prisma.automationRun.update({ where: { id: run.id }, data: { status: "running", startedAt: new Date(), attempts } });

  const actions = Array.isArray(run.automation.actions) ? (run.automation.actions as unknown as Record<string, unknown>[]) : [];
  let failed: string | null = null;

  for (const action of actions) {
    const type = String(action.type ?? "log");
    try {
      const result = await executeAction(run.tenantId, type, action, payload, run.automation.id);
      await prisma.automationStep.create({
        data: {
          runId: run.id,
          action: type,
          status: result.skipped ? "skipped" : result.ok ? "completed" : "failed",
          attempt: attempts,
          message: result.message.slice(0, 1000),
          output: (result.data ?? {}) as Prisma.InputJsonValue,
        },
      });
      if (!result.ok && !result.skipped) {
        failed = result.message;
        if (!action.optional) break;
      }
      if (result.skipped) {
        // Opt-outs and disabled features stop the remaining sending actions.
        break;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "action failed";
      failed = message;
      await prisma.automationStep.create({
        data: { runId: run.id, action: type, status: "failed", attempt: attempts, message: message.slice(0, 1000) },
      });
      if (!action.optional) break;
    }
  }

  if (!failed) {
    await prisma.automationRun.update({ where: { id: run.id }, data: { status: "completed", finishedAt: new Date(), error: null } });
    await prisma.automation.update({ where: { id: run.automationId }, data: { lastRunAt: new Date() } });
    return { status: "completed" };
  }

  if (attempts < run.maxAttempts && retryable(failed)) {
    const backoffMs = Math.min(15 * 60_000, attempts * attempts * 30_000);
    await prisma.automationRun.update({
      where: { id: run.id },
      data: { status: "pending", error: failed, scheduledFor: new Date(Date.now() + backoffMs) },
    });
    return { status: "retrying", error: failed };
  }

  await prisma.automationRun.update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date(), error: failed } });
  await prisma.automation.update({ where: { id: run.automationId }, data: { lastRunAt: new Date() } });
  return { status: "failed", error: failed };
}

export async function processDueRuns(limit = 25, tenantId?: string): Promise<{ processed: number; completed: number; failed: number }> {
  const runs = await prisma.automationRun.findMany({
    where: { status: "pending", scheduledFor: { lte: new Date() }, ...(tenantId ? { tenantId } : {}) },
    orderBy: { scheduledFor: "asc" },
    take: limit,
    select: { id: true },
  });
  let completed = 0;
  let failed = 0;
  for (const run of runs) {
    const result = await processRun(run.id);
    if (result.status === "completed") completed += 1;
    if (result.status === "failed") failed += 1;
  }
  return { processed: runs.length, completed, failed };
}

/* -------------------------------- actions -------------------------------- */

async function resolveOwner(tenantId: string, action: Record<string, unknown>, payload: Record<string, unknown>): Promise<string | null> {
  const explicit = action.userId ? String(action.userId) : null;
  if (explicit) return explicit;
  const preferred = String(action.strategy ?? "rule");
  if (preferred === "round_robin") {
    const users = await prisma.user.findMany({
      where: { tenantId, status: "active", role: { in: ["sales_rep", "manager"] } },
      select: { id: true, _count: { select: { ownedLeads: true, ownedDeals: true } } },
    });
    if (!users.length) return null;
    users.sort((a, b) => a._count.ownedLeads + a._count.ownedDeals - (b._count.ownedLeads + b._count.ownedDeals));
    return users[0]!.id;
  }
  // Rule-based assignment
  const rules = await prisma.assignmentRule.findMany({ where: { tenantId, isActive: true }, orderBy: { order: "asc" } });
  for (const rule of rules) {
    if (evaluateConditions(rule.conditions, payload)) return rule.assignToId;
  }
  const fallback = await prisma.user.findFirst({ where: { tenantId, status: "active", role: "owner" }, select: { id: true } });
  if (fallback) return fallback.id;
  const manager = await prisma.user.findFirst({ where: { tenantId, status: "active", role: { in: ["admin", "manager"] } }, select: { id: true } });
  return manager?.id ?? null;
}

async function entityContact(tenantId: string, payload: Record<string, unknown>) {
  const lead = payload.lead as Record<string, unknown> | undefined;
  const contact = payload.contact as Record<string, unknown> | undefined;
  const email = (lead?.email as string) ?? (contact?.email as string) ?? null;
  const phone = (lead?.phone as string) ?? (contact?.phone as string) ?? null;
  const leadId = lead?.id ? String(lead.id) : null;
  const contactId = contact?.id ? String(contact.id) : null;
  return { lead, contact, email, phone, leadId, contactId };
}

async function isOptedOut(tenantId: string, channel: string, address: string | null): Promise<boolean> {
  if (!address) return false;
  const match = await prisma.optOut.findFirst({ where: { tenantId, channel, address } });
  return Boolean(match);
}

export async function executeAction(
  tenantId: string,
  type: string,
  action: Record<string, unknown>,
  payload: Record<string, unknown>,
  automationId: string,
): Promise<ActionResult> {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true, timezone: true, planId: true } });
  const { lead, email, phone, leadId, contactId } = await entityContact(tenantId, payload);
  const deal = payload.deal as Record<string, unknown> | undefined;
  const conversation = payload.conversation as Record<string, unknown> | undefined;

  switch (type) {
    case "log":
      return { ok: true, message: render(String(action.message ?? "Automation executed"), payload) };

    case "assign_owner": {
      const ownerId = await resolveOwner(tenantId, action, payload);
      if (!ownerId) return { ok: false, skipped: true, message: "No eligible user available for assignment" };
      if (leadId) await prisma.lead.updateMany({ where: { id: leadId, tenantId }, data: { ownerId } });
      if (deal?.id) await prisma.deal.updateMany({ where: { id: String(deal.id), tenantId }, data: { ownerId } });
      if (conversation?.id) await prisma.conversation.updateMany({ where: { id: String(conversation.id), tenantId }, data: { assignedToId: ownerId } });
      if (contactId) await prisma.contact.updateMany({ where: { id: contactId, tenantId }, data: { ownerId } });
      return { ok: true, message: `Assigned to user ${ownerId}`, data: { ownerId } };
    }

    case "qualify_lead": {
      if (!leadId) return { ok: false, skipped: true, message: "No lead in event payload" };
      const record = await prisma.lead.findFirst({ where: { id: leadId, tenantId } });
      if (!record) return { ok: false, message: "Lead not found" };
      const qualification = qualifyLead({
        fullName: record.fullName,
        company: record.company,
        jobTitle: record.jobTitle,
        phone: record.phone,
        source: record.leadSource,
        notes: record.notes,
        value: record.value ? Number(record.value) : null,
        message: record.notes,
      });
      await prisma.lead.update({
        where: { id: record.id },
        data: { leadScore: qualification.score, qualificationCategory: qualification.category },
      });
      await prisma.activity.create({
        data: {
          tenantId,
          type: "note",
          subject: `AI qualification: ${qualification.category.toUpperCase()} (${qualification.score}/100)`,
          description: qualification.reasons.join("; ") || "Qualified by rules engine",
          relatedLeadId: record.id,
        },
      });
      return { ok: true, message: `Lead qualified as ${qualification.category} (${qualification.score})`, data: { ...qualification } };
    }

    case "set_status": {
      const status = String(action.status ?? "contacted");
      if (leadId) {
        await prisma.lead.updateMany({ where: { id: leadId, tenantId }, data: { leadStatus: status } });
        return { ok: true, message: `Lead status set to ${status}` };
      }
      return { ok: false, skipped: true, message: "No lead in event payload" };
    }

    case "adjust_score": {
      if (!leadId) return { ok: false, skipped: true, message: "No lead in event payload" };
      const by = Number(action.by ?? 5);
      const record = await prisma.lead.findFirst({ where: { id: leadId, tenantId } });
      if (!record) return { ok: false, message: "Lead not found" };
      const score = Math.max(0, Math.min(100, record.leadScore + by));
      const category = score >= 80 ? "hot" : score >= 50 ? "warm" : "cold";
      await prisma.lead.update({ where: { id: record.id }, data: { leadScore: score, qualificationCategory: category } });
      return { ok: true, message: `Lead score adjusted by ${by} to ${score}` };
    }

    case "add_tag": {
      const tag = String(action.tag ?? "automated");
      if (leadId) {
        const record = await prisma.lead.findFirst({ where: { id: leadId, tenantId }, select: { tags: true } });
        if (record && !record.tags.includes(tag)) {
          await prisma.lead.update({ where: { id: leadId }, data: { tags: { push: tag } } });
        }
        return { ok: true, message: `Tag "${tag}" added` };
      }
      return { ok: false, skipped: true, message: "No lead in event payload" };
    }

    case "create_task": {
      const hours = Number(action.dueInHours ?? 24);
      const assigneeId = action.userId ? String(action.userId) : (lead?.ownerId as string | undefined) ?? (deal?.ownerId as string | undefined) ?? null;
      const task = await prisma.task.create({
        data: {
          tenantId,
          title: render(String(action.title ?? "Follow up"), payload),
          description: action.description ? render(String(action.description), payload) : null,
          dueDate: new Date(Date.now() + hours * 3600_000),
          priority: ["low", "medium", "high", "urgent"].includes(String(action.priority)) ? (String(action.priority) as "low") : "medium",
          assigneeId,
          relatedLeadId: leadId,
          relatedDealId: deal?.id ? String(deal.id) : null,
          relatedContactId: contactId,
        },
      });
      return { ok: true, message: `Task created: ${task.title}`, data: { taskId: task.id } };
    }

    case "create_activity": {
      const activityType = String(action.activityType ?? "note");
      const activity = await prisma.activity.create({
        data: {
          tenantId,
          type: ["call", "email", "meeting", "note", "task", "sms", "whatsapp"].includes(activityType) ? (activityType as "note") : "note",
          subject: render(String(action.subject ?? "Automation activity"), payload),
          description: action.description ? render(String(action.description), payload) : null,
          relatedLeadId: leadId,
          relatedDealId: deal?.id ? String(deal.id) : null,
          relatedContactId: contactId,
          direction: "internal",
        },
      });
      return { ok: true, message: `Activity logged: ${activity.subject}`, data: { activityId: activity.id } };
    }

    case "send_email": {
      const to =
        String(action.to ?? "lead") === "owner"
          ? (lead?.ownerId ? (await prisma.user.findUnique({ where: { id: String(lead.ownerId) }, select: { email: true } }))?.email : null)
          : String(action.to ?? "lead").includes("@")
            ? String(action.to)
            : email;
      if (!to) return { ok: false, skipped: true, message: "No recipient email available" };
      if (await isOptedOut(tenantId, "email", to)) return { ok: false, skipped: true, message: `Recipient ${to} has opted out of email` };
      const result = await sendEmail(tenantId, {
        to,
        subject: render(String(action.subject ?? `Update from ${tenant?.name ?? "our team"}`), payload),
        text: render(String(action.body ?? ""), payload),
      });
      if (result.status === "not_sent") return { ok: false, message: result.reason ?? "Email not sent" };
      return { ok: true, message: `Email sent to ${to}`, data: { providerId: result.providerId ?? null } };
    }

    case "send_whatsapp": {
      if (!phone) return { ok: false, skipped: true, message: "No phone number available" };
      if (await isOptedOut(tenantId, "whatsapp", phone)) return { ok: false, skipped: true, message: "Recipient opted out of WhatsApp" };
      const result = await sendOnChannel(tenantId, "whatsapp", phone, null, render(String(action.body ?? ""), payload));
      if (result.status === "not_sent") return { ok: false, message: result.reason ?? "WhatsApp message not sent" };
      return { ok: true, message: `WhatsApp message queued to ${phone}` };
    }

    case "send_message": {
      const channel = String(action.channel ?? "email") as "email" | "whatsapp" | "instagram" | "facebook" | "website";
      const to = channel === "email" ? email : phone;
      if (!to && channel !== "website") return { ok: false, skipped: true, message: `No ${channel} address available` };
      if (to && (await isOptedOut(tenantId, channel, to))) return { ok: false, skipped: true, message: "Recipient opted out" };
      const result = await sendOnChannel(tenantId, channel, to ?? "", action.subject ? render(String(action.subject), payload) : null, render(String(action.body ?? ""), payload));
      if (result.status === "not_sent") return { ok: false, message: result.reason ?? "Message not sent" };
      return { ok: true, message: `Message sent via ${channel}` };
    }

    case "notify": {
      const title = render(String(action.title ?? "Automation alert"), payload);
      const users = await prisma.user.findMany({
        where: { tenantId, status: "active", role: { in: ((action.roles as string[]) ?? ["owner", "admin", "manager"]) as ("owner" | "admin" | "manager")[] } },
        select: { id: true },
      });
      if (!users.length) return { ok: true, skipped: true, message: "No notification recipients" };
      await prisma.notification.createMany({
        data: users.map((u) => ({
          tenantId,
          userId: u.id,
          type: String(action.notificationType ?? "automation"),
          title,
          message: render(String(action.message ?? ""), payload),
          link: leadId ? `/dashboard/leads/${leadId}` : deal?.id ? `/dashboard/deals/${String(deal.id)}` : null,
        })),
      });
      return { ok: true, message: `Notified ${users.length} user(s)` };
    }

    case "webhook": {
      await dispatchTenantWebhook(tenantId, String(action.event ?? "automation"), payload);
      return { ok: true, message: "Webhook dispatched" };
    }

    case "flag_duplicate": {
      if (!leadId) return { ok: false, skipped: true, message: "No lead in event payload" };
      const duplicateOf = action.duplicateOfId ? String(action.duplicateOfId) : (payload.duplicateOfId as string | undefined);
      await prisma.lead.updateMany({ where: { id: leadId, tenantId }, data: { duplicateOfId: duplicateOf ?? null, tags: { push: "possible-duplicate" } } });
      return { ok: true, message: "Lead flagged as possible duplicate", data: { duplicateOfId: duplicateOf ?? null } };
    }

    case "convert_lead": {
      if (!leadId) return { ok: false, skipped: true, message: "No lead in event payload" };
      await prisma.lead.updateMany({ where: { id: leadId, tenantId }, data: { leadStatus: "converted" } });
      return { ok: true, message: "Lead marked converted" };
    }

    case "request_handover": {
      if (!conversation?.id) return { ok: false, skipped: true, message: "No conversation in event payload" };
      const ownerId = await resolveOwner(tenantId, { strategy: "round_robin" }, payload);
      await prisma.conversation.updateMany({
        where: { id: String(conversation.id), tenantId },
        data: { status: "pending", aiHandled: false, assignedToId: ownerId },
      });
      await prisma.notification.create({
        data: {
          tenantId,
          userId: ownerId,
          type: "handover",
          title: "Human handover requested",
          message: `Conversation ${String(conversation.id)} needs a human reply.`,
          link: `/dashboard/conversations/${String(conversation.id)}`,
        },
      });
      return { ok: true, message: "Conversation handed over to a human" };
    }

    case "stop_followups": {
      const entityId = leadId ?? (deal?.id ? String(deal.id) : null);
      if (!entityId) return { ok: true, skipped: true, message: "Nothing to cancel" };
      const count = await cancelPendingFollowUps(tenantId, entityId, "Customer responded or converted");
      return { ok: true, message: `Cancelled ${count} pending follow-up run(s)` };
    }

    case "daily_summary": {
      const since = new Date(Date.now() - 24 * 3600_000);
      const [leads, deals, won, overdue] = await Promise.all([
        prisma.lead.count({ where: { tenantId, createdAt: { gte: since } } }),
        prisma.deal.count({ where: { tenantId, updatedAt: { gte: since } } }),
        prisma.deal.findMany({ where: { tenantId, closedAt: { gte: since }, stage: { isClosedWon: true } }, select: { value: true } }),
        prisma.task.count({ where: { tenantId, status: { in: ["open", "in_progress"] }, dueDate: { lt: new Date() } } }),
      ]);
      const revenue = won.reduce((sum, d) => sum + Number(d.value), 0);
      const owners = await prisma.user.findMany({ where: { tenantId, role: { in: ["owner", "admin"] }, status: "active" }, select: { email: true } });
      const summary = `Last 24h: ${leads} new leads, ${deals} deals updated, ${won.length} won (${revenue.toFixed(2)}), ${overdue} overdue tasks.`;
      await prisma.notification.createMany({
        data: owners.map((o) => ({ tenantId, type: "daily_summary", title: "Daily sales summary", message: summary, link: "/dashboard/overview" })),
      });
      if (owners.length) {
        const emailResult = await sendEmail(tenantId, { to: owners[0]!.email, subject: "Daily sales summary", text: summary });
        if (emailResult.status === "not_sent") return { ok: true, message: `${summary} (email not sent: ${emailResult.reason})` };
      }
      return { ok: true, message: summary };
    }

    case "inactivity_scan": {
      const cutoff = new Date(Date.now() - Number(action.days ?? 14) * 86400_000);
      const stale = await prisma.lead.findMany({
        where: { tenantId, archivedAt: null, lastActivityAt: { lt: cutoff }, leadStatus: { notIn: ["converted", "lost", "closed_lost"] } },
        take: 50,
      });
      for (const leadRow of stale) {
        const ownerId = leadRow.ownerId ?? (await resolveOwner(tenantId, { strategy: "round_robin" }, { lead: leadRow }));
        await prisma.task.create({
          data: {
            tenantId,
            title: `Re-engage ${leadRow.fullName}`,
            description: `No activity for ${Number(action.days ?? 14)} days.`,
            dueDate: new Date(Date.now() + 86400_000),
            priority: "medium",
            assigneeId: ownerId,
            relatedLeadId: leadRow.id,
          },
        });
      }
      return { ok: true, message: `Created ${stale.length} re-engagement task(s)` };
    }

    default:
      return { ok: false, message: `Unknown automation action: ${type}` };
  }
}

/* -------------------------------- schedules ------------------------------- */

function zonedParts(date: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = fmt.formatToParts(date).reduce<Record<string, string>>((acc, p) => {
    acc[p.type] = p.value;
    return acc;
  }, {});
  return {
    hour: Number(parts.hour === "24" ? "0" : parts.hour),
    minute: Number(parts.minute),
    weekday: parts.weekday,
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

export function cronMatches(cron: string, timeZone: string, now = new Date()): boolean {
  const [minute, hour] = cron.trim().split(/\s+/);
  if (minute === undefined || hour === undefined) return false;
  const z = zonedParts(now, timeZone);
  const matchField = (field: string, value: number): boolean => {
    if (field === "*") return true;
    if (field.startsWith("*/")) return value % Number(field.slice(2)) === 0;
    return field.split(",").map(Number).includes(value);
  };
  return matchField(minute, z.minute) && matchField(hour, z.hour);
}

/** Runs timezone-aware scheduled automations at most once per due minute. */
export async function runScheduledAutomations(now = new Date()): Promise<{ triggered: number }> {
  const automations = await prisma.automation.findMany({
    where: { isActive: true, isPaused: false, scheduleCron: { not: null }, OR: [{ lastRunAt: null }, { lastRunAt: { lt: new Date(now.getTime() - 55_000) } }] },
  });
  let triggered = 0;
  for (const automation of automations) {
    if (!automation.scheduleCron) continue;
    if (!cronMatches(automation.scheduleCron, automation.timezone || "UTC", now)) continue;
    const bucket = `${now.toISOString().slice(0, 16)}`;
    try {
      const run = await prisma.automationRun.create({
        data: {
          tenantId: automation.tenantId,
          automationId: automation.id,
          status: "pending",
          triggerEvent: "schedule",
          entityType: "schedule",
          idempotencyKey: `${automation.id}:schedule:${bucket}`,
          maxAttempts: automation.maxRetries,
          context: { scheduledFor: bucket } as Prisma.InputJsonValue,
        },
      });
      await prisma.automation.update({ where: { id: automation.id }, data: { lastRunAt: now } });
      await processRun(run.id);
      triggered += 1;
    } catch (err) {
      if ((err as { code?: string }).code !== "P2002") console.error("[automation] schedule failed", err);
    }
  }
  return { triggered };
}

/** Marks overdue tasks and emits the task.overdue event (idempotent per day). */
export async function scanOverdueTasks(now = new Date()): Promise<number> {
  const overdue = await prisma.task.findMany({
    where: { status: { in: ["open", "in_progress"] }, dueDate: { lt: now } },
    take: 100,
    include: { tenant: { select: { id: true } } },
  });
  let count = 0;
  for (const task of overdue) {
    await emitEvent({
      tenantId: task.tenantId,
      event: "task.overdue",
      entityType: "task",
      entityId: task.id,
      dedupeKey: `overdue-${task.id}-${now.toISOString().slice(0, 10)}`,
      payload: { task: { ...task, dueDate: task.dueDate?.toISOString() } },
    });
    count += 1;
  }
  return count;
}
