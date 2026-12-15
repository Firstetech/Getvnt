import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { qualifyLead } from "@/lib/ai";
import { cancelPendingFollowUps } from "@/lib/automation/engine";
import { dispatchAutomation } from "@/lib/automation/dispatch";
import { requireWithinLimit } from "@/lib/entitlements";

export const LEAD_STATUSES = ["new", "contacted", "qualified", "proposal", "converted", "lost"] as const;

export interface LeadInput {
  fullName: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  companyId?: string | null;
  jobTitle?: string | null;
  leadSource?: string;
  leadStatus?: string;
  ownerId?: string | null;
  tags?: string[];
  customFields?: Record<string, unknown> | null;
  notes?: string | null;
  sourceUrl?: string | null;
  value?: number | null;
  currency?: string;
  metadata?: Record<string, unknown> | null;
}

export function dedupeHash(email?: string | null, phone?: string | null): string | null {
  const e = (email ?? "").trim().toLowerCase();
  const p = (phone ?? "").replace(/[^\d+]/g, "");
  if (!e && !p) return null;
  return createHash("sha256").update(`${e}|${p}`).digest("hex");
}

export async function findDuplicateLead(tenantId: string, email?: string | null, phone?: string | null, excludeId?: string) {
  const e = email?.trim().toLowerCase();
  const p = phone?.replace(/[^\d+]/g, "");
  if (!e && !p) return null;
  return prisma.lead.findFirst({
    where: {
      tenantId,
      archivedAt: null,
      id: excludeId ? { not: excludeId } : undefined,
      OR: [e ? { email: { equals: e, mode: "insensitive" } } : undefined, p ? { phone: p } : undefined].filter(Boolean) as Prisma.LeadWhereInput[],
    },
    select: { id: true, fullName: true, email: true, ownerId: true, leadStatus: true },
  });
}

export async function createLead(tenantId: string, input: LeadInput, opts: { rejectDuplicates?: boolean; actorId?: string } = {}) {
  await requireWithinLimit(tenantId, "leads");
  const email = input.email.trim().toLowerCase();
  const phone = input.phone?.trim() || null;
  const duplicate = await findDuplicateLead(tenantId, email, phone);
  if (duplicate && opts.rejectDuplicates) {
    throw new ApiError("A lead with this email or phone already exists", 409, { duplicateId: duplicate.id });
  }

  const qualification = qualifyLead({
    fullName: input.fullName,
    company: input.company,
    jobTitle: input.jobTitle,
    phone,
    source: input.leadSource,
    notes: input.notes,
    value: input.value,
    message: input.notes,
  });

  const lead = await prisma.lead.create({
    data: {
      tenantId,
      fullName: input.fullName.trim(),
      email,
      phone,
      company: input.company ?? null,
      companyId: input.companyId ?? null,
      jobTitle: input.jobTitle ?? null,
      leadSource: (input.leadSource ?? "manual") as Prisma.LeadCreateInput["leadSource"],
      leadStatus: input.leadStatus ?? "new",
      leadScore: qualification.score,
      qualificationCategory: qualification.category,
      ownerId: input.ownerId ?? opts.actorId ?? null,
      tags: input.tags ?? [],
      customFields: (input.customFields ?? undefined) as Prisma.InputJsonValue | undefined,
      notes: input.notes ?? null,
      sourceUrl: input.sourceUrl ?? null,
      value: input.value ?? 0,
      currency: input.currency ?? "USD",
      metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      duplicateOfId: duplicate?.id ?? null,
      dedupeHash: dedupeHash(email, phone),
    },
  });

  await prisma.activity.create({
    data: {
      tenantId,
      type: "note",
      subject: "Lead captured",
      description: `Captured from ${lead.leadSource.replace("_", " ")}${duplicate ? ` · possible duplicate of ${duplicate.fullName}` : ""}.`,
      relatedLeadId: lead.id,
      direction: "internal",
      ownerId: opts.actorId ?? null,
    },
  });

  const payload = { lead: serializeLead(lead), duplicate: Boolean(duplicate), duplicateOfId: duplicate?.id ?? null, tenant: { id: tenantId } };
  await dispatchAutomation({ tenantId, event: "lead.created", entityType: "lead", entityId: lead.id, payload, dedupeKey: `created-${lead.id}` });
  if (lead.leadScore >= 80 || duplicate) {
    await dispatchAutomation({ tenantId, event: "lead.updated", entityType: "lead", entityId: lead.id, payload, dedupeKey: `qualify-${lead.id}` });
  }

  return { lead, duplicate: duplicate ?? null, qualification };
}

export function serializeLead(lead: Record<string, unknown>) {
  return {
    ...lead,
    value: lead.value !== null && lead.value !== undefined ? Number(lead.value) : 0,
    createdAt: lead.createdAt instanceof Date ? lead.createdAt.toISOString() : lead.createdAt,
    updatedAt: lead.updatedAt instanceof Date ? lead.updatedAt.toISOString() : lead.updatedAt,
    lastActivityAt: lead.lastActivityAt instanceof Date ? lead.lastActivityAt.toISOString() : lead.lastActivityAt,
    nextFollowUp: lead.nextFollowUp instanceof Date ? lead.nextFollowUp.toISOString() : lead.nextFollowUp,
    archivedAt: lead.archivedAt instanceof Date ? lead.archivedAt.toISOString() : lead.archivedAt,
  };
}

export async function updateLead(tenantId: string, id: string, input: Partial<LeadInput> & { archived?: boolean }) {
  const existing = await prisma.lead.findFirst({ where: { id, tenantId } });
  if (!existing) throw new ApiError("Lead not found", 404);

  const data: Prisma.LeadUncheckedUpdateInput = {};
  if (input.fullName !== undefined) data.fullName = input.fullName.trim();
  if (input.email !== undefined) data.email = input.email.trim().toLowerCase();
  if (input.phone !== undefined) data.phone = input.phone?.trim() || null;
  if (input.company !== undefined) data.company = input.company;
  if (input.companyId !== undefined) data.companyId = input.companyId;
  if (input.jobTitle !== undefined) data.jobTitle = input.jobTitle;
  if (input.leadSource !== undefined) data.leadSource = input.leadSource as Prisma.LeadUpdateInput["leadSource"];
  if (input.leadStatus !== undefined) data.leadStatus = input.leadStatus;
  if (input.ownerId !== undefined) data.ownerId = input.ownerId;
  if (input.tags !== undefined) data.tags = input.tags;
  if (input.customFields !== undefined) data.customFields = (input.customFields ?? Prisma.JsonNull) as Prisma.InputJsonValue;
  if (input.notes !== undefined) data.notes = input.notes;
  if (input.sourceUrl !== undefined) data.sourceUrl = input.sourceUrl;
  if (input.value !== undefined) data.value = input.value ?? 0;
  if (input.currency !== undefined) data.currency = input.currency;
  if (input.metadata !== undefined) data.metadata = (input.metadata ?? Prisma.JsonNull) as Prisma.InputJsonValue;
  if (input.archived === true) data.archivedAt = new Date();
  if (input.archived === false) data.archivedAt = null;
  if (input.email !== undefined || input.phone !== undefined) {
    data.dedupeHash = dedupeHash(input.email ?? existing.email, input.phone ?? existing.phone);
  }
  data.lastActivityAt = new Date();

  const lead = await prisma.lead.update({ where: { id }, data });

  const statusChanged = input.leadStatus !== undefined && input.leadStatus !== existing.leadStatus;
  const scoreChanged = lead.leadScore !== existing.leadScore;
  if (statusChanged) {
    await prisma.activity.create({
      data: {
        tenantId,
        type: "note",
        subject: `Lead status: ${existing.leadStatus} → ${lead.leadStatus}`,
        relatedLeadId: lead.id,
        direction: "internal",
      },
    });
    if (lead.leadStatus === "converted") await cancelPendingFollowUps(tenantId, lead.id, "Lead converted");
  }

  const payload = { lead: serializeLead(lead), previous: serializeLead(existing), status: { from: existing.leadStatus, to: lead.leadStatus }, tenant: { id: tenantId } };
  await dispatchAutomation({ tenantId, event: "lead.updated", entityType: "lead", entityId: lead.id, payload, dedupeKey: `updated-${lead.id}-${Date.now()}` });
  if (statusChanged) {
    await dispatchAutomation({ tenantId, event: "lead.status_changed", entityType: "lead", entityId: lead.id, payload, dedupeKey: `status-${lead.id}-${lead.leadStatus}-${Math.floor(Date.now() / 60000)}` });
  }
  if (scoreChanged) {
    await dispatchAutomation({ tenantId, event: "lead.score_changed", entityType: "lead", entityId: lead.id, payload, dedupeKey: `score-${lead.id}-${Math.floor(Date.now() / 60000)}` });
  }
  return lead;
}

export async function archiveLead(tenantId: string, id: string) {
  const result = await prisma.lead.updateMany({ where: { id, tenantId }, data: { archivedAt: new Date() } });
  if (!result.count) throw new ApiError("Lead not found", 404);
  await cancelPendingFollowUps(tenantId, id, "Lead archived");
}

export async function bulkUpdateLeads(tenantId: string, ids: string[], action: string, payload: { ownerId?: string; status?: string; tag?: string; value?: number }) {
  if (!ids.length) throw new ApiError("No leads selected", 422);
  const scoped = { id: { in: ids }, tenantId };
  switch (action) {
    case "assign": {
      if (!payload.ownerId) throw new ApiError("ownerId is required", 422);
      const user = await prisma.user.findFirst({ where: { id: payload.ownerId, tenantId } });
      if (!user) throw new ApiError("Assignee not found in this workspace", 404);
      return prisma.lead.updateMany({ where: scoped, data: { ownerId: payload.ownerId } });
    }
    case "status": {
      if (!payload.status) throw new ApiError("status is required", 422);
      return prisma.lead.updateMany({ where: scoped, data: { leadStatus: payload.status, lastActivityAt: new Date() } });
    }
    case "archive":
      return prisma.lead.updateMany({ where: scoped, data: { archivedAt: new Date() } });
    case "tag": {
      if (!payload.tag) throw new ApiError("tag is required", 422);
      const leads = await prisma.lead.findMany({ where: scoped, select: { id: true, tags: true } });
      for (const lead of leads) {
        if (!lead.tags.includes(payload.tag)) await prisma.lead.update({ where: { id: lead.id }, data: { tags: { push: payload.tag } } });
      }
      return { count: leads.length };
    }
    default:
      throw new ApiError("Unsupported bulk action", 422);
  }
}

/* ---------------------------------- CSV ---------------------------------- */

export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") field += ch;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim() !== ""));
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  return body.map((r) => Object.fromEntries(keys.map((k, idx) => [k, (r[idx] ?? "").trim()])));
}

export async function importLeadsCsv(tenantId: string, csv: string, actorId?: string) {
  const rows = parseCsv(csv);
  if (!rows.length) throw new ApiError("CSV contains no data rows", 422);
  if (rows.length > 2000) throw new ApiError("Import is limited to 2000 rows per file", 422);
  let created = 0;
  let duplicates = 0;
  const errors: string[] = [];
  for (const [index, row] of rows.entries()) {
    try {
      const email = row.email || row["e-mail"] || "";
      const fullName = row.full_name || row.name || `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim();
      if (!email || !fullName) throw new Error("missing name or email");
      const result = await createLead(
        tenantId,
        {
          fullName,
          email,
          phone: row.phone || null,
          company: row.company || null,
          jobTitle: row.job_title || row.title || null,
          leadSource: row.source || row.lead_source || "csv",
          tags: row.tags ? row.tags.split(/[;|]/).map((t) => t.trim()).filter(Boolean) : ["csv-import"],
          notes: row.notes || null,
          value: row.value ? Number(row.value) : 0,
        },
        { actorId },
      );
      if (result.duplicate) duplicates += 1;
      created += 1;
    } catch (err) {
      errors.push(`Row ${index + 2}: ${err instanceof Error ? err.message : "failed"}`);
    }
  }
  return { created, duplicates, errors: errors.slice(0, 50), total: rows.length };
}

export function leadsToCsv(leads: Record<string, unknown>[]): string {
  const headers = ["full_name", "email", "phone", "company", "job_title", "source", "status", "score", "owner", "tags", "created_at"];
  const escape = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(",")];
  for (const lead of leads) {
    lines.push(
      [
        lead.fullName,
        lead.email,
        lead.phone,
        lead.company,
        lead.jobTitle,
        lead.leadSource,
        lead.leadStatus,
        lead.leadScore,
        (lead.owner as { firstName?: string; lastName?: string } | undefined)?.firstName ?? "",
        Array.isArray(lead.tags) ? (lead.tags as string[]).join(";") : "",
        lead.createdAt,
      ]
        .map(escape)
        .join(","),
    );
  }
  return lines.join("\n");
}
