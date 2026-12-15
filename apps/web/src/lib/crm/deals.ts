import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";
import { dispatchAutomation } from "@/lib/automation/dispatch";

export const DEFAULT_STAGES = [
  { key: "new", name: "New Opportunity", order: 0, probability: 10, color: "#94a3b8" },
  { key: "qualified", name: "Qualified", order: 1, probability: 30, color: "#7438ed" },
  { key: "proposal", name: "Proposal", order: 2, probability: 55, color: "#7c3aed" },
  { key: "negotiation", name: "Negotiation", order: 3, probability: 75, color: "#12bfa8" },
  { key: "won", name: "Closed Won", order: 4, probability: 100, color: "#16a34a", isClosedWon: true },
  { key: "lost", name: "Closed Lost", order: 5, probability: 0, color: "#ef4444", isClosedLost: true },
];

export async function ensureDefaultPipeline(tenantId: string) {
  const existing = await prisma.pipeline.findFirst({ where: { tenantId, isDefault: true }, include: { stages: true } });
  if (existing) return existing;
  return prisma.pipeline.create({
    data: {
      tenantId,
      name: "Sales Pipeline",
      isDefault: true,
      stages: {
        create: DEFAULT_STAGES.map((s) => ({
          key: s.key,
          name: s.name,
          order: s.order,
          probability: s.probability,
          color: s.color,
          isClosedWon: Boolean(s.isClosedWon),
          isClosedLost: Boolean(s.isClosedLost),
        })),
      },
    },
    include: { stages: true },
  });
}

export interface DealInput {
  name: string;
  value?: number;
  currency?: string;
  probability?: number;
  pipelineId?: string | null;
  stageId?: string | null;
  stageKey?: string;
  companyId?: string | null;
  leadId?: string | null;
  contactId?: string | null;
  ownerId?: string | null;
  closeDate?: Date | null;
  notes?: string | null;
}

export async function createDeal(tenantId: string, input: DealInput, actorId?: string) {
  const pipeline = input.pipelineId
    ? await prisma.pipeline.findFirst({ where: { id: input.pipelineId, tenantId }, include: { stages: true } })
    : await ensureDefaultPipeline(tenantId);
  if (!pipeline) throw new ApiError("Pipeline not found", 404);

  const stage = input.stageId
    ? pipeline.stages.find((s) => s.id === input.stageId)
    : pipeline.stages.find((s) => s.key === (input.stageKey ?? "new")) ?? pipeline.stages.sort((a, b) => a.order - b.order)[0];
  if (!stage) throw new ApiError("Pipeline stage not found", 404);

  if (input.companyId) {
    const company = await prisma.company.findFirst({ where: { id: input.companyId, tenantId } });
    if (!company) throw new ApiError("Company not found in this workspace", 404);
  }
  if (input.leadId) {
    const lead = await prisma.lead.findFirst({ where: { id: input.leadId, tenantId } });
    if (!lead) throw new ApiError("Lead not found in this workspace", 404);
  }

  const deal = await prisma.deal.create({
    data: {
      tenantId,
      name: input.name.trim(),
      value: input.value ?? 0,
      currency: input.currency ?? "USD",
      probability: input.probability ?? stage.probability,
      pipelineId: pipeline.id,
      stageId: stage.id,
      companyId: input.companyId ?? null,
      leadId: input.leadId ?? null,
      contactId: input.contactId ?? null,
      ownerId: input.ownerId ?? actorId ?? null,
      closeDate: input.closeDate ?? null,
      notes: input.notes ?? null,
      stageHistory: { create: { toStageId: stage.id, changedById: actorId ?? null, note: "Deal created" } },
    },
    include: { stage: true, pipeline: true, company: true, lead: true, contact: true, owner: true },
  });

  await prisma.activity.create({
    data: { tenantId, type: "note", subject: `Deal created: ${deal.name}`, relatedDealId: deal.id, direction: "internal", ownerId: actorId ?? null },
  });
  await dispatchAutomation({
    tenantId,
    event: "deal.created",
    entityType: "deal",
    entityId: deal.id,
    dedupeKey: `created-${deal.id}`,
    payload: { deal: serializeDeal(deal), tenant: { id: tenantId } },
  });
  return deal;
}

export function serializeDeal(deal: Record<string, unknown>) {
  const stage = deal.stage as { key?: string; name?: string; id?: string } | null | undefined;
  return {
    ...deal,
    value: deal.value !== null && deal.value !== undefined ? Number(deal.value) : 0,
    stage: stage?.key ?? deal.stage,
    stageId: stage?.id ?? deal.stageId,
    stageName: stage?.name ?? null,
    closeDate: deal.closeDate instanceof Date ? deal.closeDate.toISOString() : deal.closeDate,
    createdAt: deal.createdAt instanceof Date ? deal.createdAt.toISOString() : deal.createdAt,
    updatedAt: deal.updatedAt instanceof Date ? deal.updatedAt.toISOString() : deal.updatedAt,
    closedAt: deal.closedAt instanceof Date ? deal.closedAt.toISOString() : deal.closedAt,
  };
}

export async function changeDealStage(
  tenantId: string,
  dealId: string,
  target: { stageId?: string; stageKey?: string },
  actorId?: string,
  note?: string,
) {
  const deal = await prisma.deal.findFirst({ where: { id: dealId, tenantId }, include: { stage: true, pipeline: true } });
  if (!deal) throw new ApiError("Deal not found", 404);
  const pipelineId = deal.pipelineId ?? (await ensureDefaultPipeline(tenantId)).id;
  const stages = await prisma.pipelineStage.findMany({ where: { pipelineId } });
  const stage = target.stageId ? stages.find((s) => s.id === target.stageId) : stages.find((s) => s.key === target.stageKey);
  if (!stage) throw new ApiError("Stage not found in this pipeline", 404);
  if (deal.stageId === stage.id) return deal;

  const updated = await prisma.deal.update({
    where: { id: deal.id },
    data: {
      stageId: stage.id,
      pipelineId,
      probability: stage.probability,
      closedAt: stage.isClosedWon || stage.isClosedLost ? new Date() : null,
      stageHistory: { create: { fromStageId: deal.stageId, toStageId: stage.id, changedById: actorId ?? null, note: note ?? null } },
    },
    include: { stage: true, pipeline: true, company: true, lead: true, contact: true, owner: true },
  });

  await prisma.activity.create({
    data: {
      tenantId,
      type: "note",
      subject: `Deal stage: ${deal.stage?.name ?? "—"} → ${stage.name}`,
      description: note ?? null,
      relatedDealId: deal.id,
      direction: "internal",
      ownerId: actorId ?? null,
    },
  });

  if (stage.isClosedWon) {
    if (updated.leadId) await prisma.lead.updateMany({ where: { id: updated.leadId, tenantId }, data: { leadStatus: "converted", lastActivityAt: new Date() } });
    if (updated.contactId) await prisma.contact.updateMany({ where: { id: updated.contactId, tenantId }, data: { status: "customer" } });
  }

  const payload = {
    deal: serializeDeal(updated),
    stage: { id: stage.id, name: stage.name, key: stage.key },
    previousStage: { id: deal.stageId, name: deal.stage?.name ?? null, key: deal.stage?.key ?? null },
    tenant: { id: tenantId },
  };
  await dispatchAutomation({ tenantId, event: "deal.stage_changed", entityType: "deal", entityId: deal.id, payload, dedupeKey: `stage-${deal.id}-${stage.id}-${Math.floor(Date.now() / 60000)}` });
  if (stage.isClosedWon) {
    await dispatchAutomation({ tenantId, event: "deal.won", entityType: "deal", entityId: deal.id, payload, dedupeKey: `won-${deal.id}` });
  }
  if (stage.isClosedLost) {
    await dispatchAutomation({ tenantId, event: "deal.lost", entityType: "deal", entityId: deal.id, payload, dedupeKey: `lost-${deal.id}` });
  }
  return updated;
}

export async function updateDeal(tenantId: string, id: string, input: Partial<DealInput> & { wonReason?: string | null; lostReason?: string | null; archived?: boolean }) {
  const existing = await prisma.deal.findFirst({ where: { id, tenantId } });
  if (!existing) throw new ApiError("Deal not found", 404);
  const data: Prisma.DealUncheckedUpdateInput = {};
  if (input.name !== undefined) data.name = input.name.trim();
  if (input.value !== undefined) data.value = input.value;
  if (input.currency !== undefined) data.currency = input.currency;
  if (input.probability !== undefined) data.probability = input.probability;
  if (input.companyId !== undefined) data.companyId = input.companyId;
  if (input.leadId !== undefined) data.leadId = input.leadId;
  if (input.contactId !== undefined) data.contactId = input.contactId;
  if (input.ownerId !== undefined) data.ownerId = input.ownerId;
  if (input.closeDate !== undefined) data.closeDate = input.closeDate;
  if (input.notes !== undefined) data.notes = input.notes;
  if (input.wonReason !== undefined) data.wonReason = input.wonReason;
  if (input.lostReason !== undefined) data.lostReason = input.lostReason;
  if (input.archived === true) data.archivedAt = new Date();
  if (input.archived === false) data.archivedAt = null;

  if (input.stageId || input.stageKey) {
    return changeDealStage(tenantId, id, { stageId: input.stageId ?? undefined, stageKey: input.stageKey }, undefined, "Updated");
  }
  return prisma.deal.update({ where: { id }, data, include: { stage: true, pipeline: true, company: true, lead: true, contact: true, owner: true } });
}
