import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/http";

export interface AutomationTemplate {
  key: string;
  name: string;
  description: string;
  category: "leads" | "deals" | "tasks" | "conversations" | "reporting";
  trigger: string;
  conditions?: Record<string, unknown>;
  actions: Record<string, unknown>[];
  scheduleCron?: string;
}

export const AUTOMATION_TEMPLATES: AutomationTemplate[] = [
  {
    key: "new_lead_capture",
    name: "New Lead Capture",
    description: "Acknowledge every new lead, assign an owner, log the capture and alert the team.",
    category: "leads",
    trigger: "lead.created",
    actions: [
      { type: "assign_owner", strategy: "rule" },
      { type: "create_activity", activityType: "note", subject: "Lead captured", description: "Captured from {{lead.leadSource}}." },
      { type: "create_task", title: "First contact with {{lead.fullName}}", dueInHours: 1, priority: "high" },
      { type: "notify", title: "New lead captured", message: "{{lead.fullName}} from {{lead.company}} was captured.", roles: ["owner", "admin", "manager"] },
    ],
  },
  {
    key: "automatic_lead_qualification",
    name: "Automatic Lead Qualification",
    description: "Score and categorise leads using the qualification engine as soon as they arrive.",
    category: "leads",
    trigger: "lead.created",
    actions: [{ type: "qualify_lead" }],
  },
  {
    key: "hot_lead_notification",
    name: "Hot Lead Notification",
    description: "Alert managers when a lead reaches a hot score so it can be worked immediately.",
    category: "leads",
    trigger: "lead.updated",
    conditions: { all: [{ field: "lead.leadScore", op: "gte", value: 80 }] },
    actions: [
      { type: "notify", title: "Hot lead: {{lead.fullName}}", message: "Score {{lead.leadScore}}/100. Respond within 15 minutes.", roles: ["owner", "admin", "manager"] },
      { type: "create_task", title: "Call hot lead {{lead.fullName}}", dueInHours: 1, priority: "urgent" },
      { type: "send_email", to: "owner", subject: "Hot lead alert: {{lead.fullName}}", body: "{{lead.fullName}} scored {{lead.leadScore}}. Please follow up now." },
    ],
  },
  {
    key: "automatic_lead_assignment",
    name: "Automatic Lead Assignment",
    description: "Distribute new leads across active sales reps using round-robin assignment.",
    category: "leads",
    trigger: "lead.created",
    actions: [{ type: "assign_owner", strategy: "round_robin" }],
  },
  {
    key: "first_response",
    name: "First Response Automation",
    description: "Send an immediate acknowledgement and create a 15-minute response task.",
    category: "leads",
    trigger: "lead.created",
    actions: [
      { type: "send_email", to: "lead", subject: "Thanks for contacting {{tenant.name}}", body: "Hi {{lead.fullName}}, thanks for reaching out. A team member will reply shortly." },
      { type: "create_task", title: "Respond to {{lead.fullName}} within 15 minutes", dueInHours: 0.25, priority: "urgent" },
    ],
  },
  {
    key: "follow_up_sequence",
    name: "Follow-up Sequence",
    description: "Send a follow-up 24 hours after capture and create a reminder task.",
    category: "leads",
    trigger: "lead.created",
    conditions: { delaySeconds: 86400 },
    actions: [
      { type: "send_email", to: "lead", subject: "Following up on your enquiry", body: "Hi {{lead.fullName}}, just checking in to see if you need anything from us." },
      { type: "create_task", title: "Follow up with {{lead.fullName}}", dueInHours: 2, priority: "medium" },
    ],
  },
  {
    key: "deal_stage_change",
    name: "Deal Stage Change",
    description: "Log every stage change and notify the deal owner.",
    category: "deals",
    trigger: "deal.stage_changed",
    actions: [
      { type: "create_activity", activityType: "note", subject: "Deal moved to {{stage.name}}", description: "{{deal.name}} moved from {{previousStage.name}} to {{stage.name}}." },
      { type: "notify", title: "Deal stage changed", message: "{{deal.name}} is now in {{stage.name}}.", roles: ["owner", "admin", "manager"] },
    ],
  },
  {
    key: "proposal_follow_up",
    name: "Proposal Follow-up",
    description: "Two days after a proposal is sent, create a follow-up task and email the contact.",
    category: "deals",
    trigger: "deal.stage_changed",
    conditions: { all: [{ field: "stage.name", op: "contains", value: "proposal" }], delaySeconds: 172800 },
    actions: [
      { type: "create_task", title: "Follow up on proposal: {{deal.name}}", dueInHours: 4, priority: "high" },
      { type: "send_email", to: "lead", subject: "Following up on our proposal", body: "Hi {{lead.fullName}}, did you have a chance to review the proposal for {{deal.name}}?" },
    ],
  },
  {
    key: "lost_deal_recovery",
    name: "Lost Deal Recovery",
    description: "Re-engage a lost deal after seven days with a recovery task and email.",
    category: "deals",
    trigger: "deal.lost",
    conditions: { delaySeconds: 604800 },
    actions: [
      { type: "create_task", title: "Recovery outreach: {{deal.name}}", dueInHours: 24, priority: "medium" },
      { type: "send_email", to: "lead", subject: "Can we pick this back up?", body: "Hi {{lead.fullName}}, we'd like to understand what changed and whether we can help." },
    ],
  },
  {
    key: "customer_conversion",
    name: "Customer Conversion",
    description: "Mark the lead converted, start onboarding and notify the team when a deal is won.",
    category: "deals",
    trigger: "deal.won",
    actions: [
      { type: "convert_lead" },
      { type: "stop_followups" },
      { type: "create_task", title: "Onboarding kickoff: {{deal.name}}", dueInHours: 24, priority: "high" },
      { type: "notify", title: "Deal won", message: "{{deal.name}} closed for {{deal.value}}.", roles: ["owner", "admin", "manager"] },
    ],
  },
  {
    key: "missed_follow_up",
    name: "Missed Follow-up Reminder",
    description: "When a task becomes overdue, remind the assignee and their manager.",
    category: "tasks",
    trigger: "task.overdue",
    actions: [
      { type: "notify", title: "Overdue task: {{task.title}}", message: "This task was due {{task.dueDate}}.", roles: ["owner", "admin", "manager"] },
      { type: "send_email", to: "owner", subject: "Overdue task: {{task.title}}", body: "The task \"{{task.title}}\" is overdue." },
    ],
  },
  {
    key: "duplicate_lead_detection",
    name: "Duplicate Lead Detection",
    description: "Flag and alert when an incoming lead matches an existing record.",
    category: "leads",
    trigger: "lead.created",
    conditions: { all: [{ field: "duplicate", op: "eq", value: true }] },
    actions: [
      { type: "flag_duplicate" },
      { type: "notify", title: "Possible duplicate lead", message: "{{lead.fullName}} matches an existing lead ({{duplicateOfId}}).", roles: ["owner", "admin", "manager"] },
    ],
  },
  {
    key: "inactivity_reengagement",
    name: "Customer Inactivity",
    description: "Daily scan for leads with no activity for 14 days and create re-engagement tasks.",
    category: "leads",
    trigger: "schedule.daily",
    scheduleCron: "0 9 * * *",
    actions: [{ type: "inactivity_scan", days: 14 }],
  },
  {
    key: "daily_sales_summary",
    name: "Daily Sales Summary",
    description: "Email owners a timezone-aware summary of yesterday's pipeline activity.",
    category: "reporting",
    trigger: "schedule.daily",
    scheduleCron: "0 8 * * *",
    actions: [{ type: "daily_summary" }],
  },
  {
    key: "ai_human_handover",
    name: "AI Human Handover",
    description: "When the AI cannot answer or a customer asks for a person, assign the conversation to a human.",
    category: "conversations",
    trigger: "conversation.handover",
    actions: [
      { type: "request_handover" },
      { type: "notify", title: "Conversation needs a human", message: "A customer requested a human or the AI escalated the conversation.", roles: ["owner", "admin", "manager", "support_rep"] },
    ],
  },
  {
    key: "lead_nurture_sequence",
    name: "Lead Nurture Drip",
    description: "Multi-step email drip campaign: welcome, value-add, case study, demo offer, and final touch.",
    category: "leads",
    trigger: "lead.created",
    actions: [
      { type: "send_email", to: "lead", subject: "Welcome to {{tenant.name}}!", body: "Hi {{lead.fullName}}, welcome! Here's what makes us different...", delaySeconds: 0 },
      { type: "send_email", to: "lead", subject: "How {{tenant.name}} helps teams like yours", body: "Hi {{lead.fullName}}, teams in {{lead.industry}} save 40% time with us...", delaySeconds: 172800 },
      { type: "send_email", to: "lead", subject: "See how {{similarCompany}} grew 3x", body: "Hi {{lead.fullName}}, {{similarCompany}} achieved 3x growth...", delaySeconds: 432000 },
      { type: "send_email", to: "lead", subject: "Ready for a personalised demo?", body: "Hi {{lead.fullName}}, let's show you exactly how this works for {{lead.company}}...", delaySeconds: 604800 },
      { type: "create_task", title: "Final check-in: {{lead.fullName}}", dueInHours: 24, priority: "medium", delaySeconds: 777600 },
    ],
  },
  {
    key: "large_deal_alert",
    name: "High-Value Deal Alert",
    description: "Instantly notify leadership when a deal above $50k is created or moves to negotiation.",
    category: "deals",
    trigger: "deal.created",
    conditions: { all: [{ field: "deal.value", op: "gte", value: 50000 }] },
    actions: [
      { type: "notify", title: "🔥 High-value deal: {{deal.name}}", message: "{{deal.value}} deal created by {{owner.name}}.", roles: ["owner", "admin", "manager"] },
      { type: "send_email", to: "owner", subject: "High-value deal alert: {{deal.name}}", body: "A {{deal.value}} deal was created. Please review strategy with leadership.", priority: "high" },
      { type: "create_task", title: "Executive review: {{deal.name}}", dueInHours: 4, priority: "urgent" },
    ],
  },
  {
    key: "meeting_follow_up",
    name: "Post-Meeting Follow-up",
    description: "After a meeting is completed, send a recap email and create next-step tasks.",
    category: "conversations",
    trigger: "meeting.completed",
    actions: [
      { type: "send_email", to: "lead", subject: "Recap: Our meeting on {{meeting.date}}", body: "Hi {{lead.fullName}}, thanks for your time today. Here's a summary of what we discussed..." },
      { type: "create_task", title: "Send meeting recap to {{lead.fullName}}", dueInHours: 2, priority: "high" },
      { type: "create_task", title: "Schedule next steps for {{deal.name}}", dueInHours: 24, priority: "medium" },
    ],
  },
  {
    key: "contact_birthday_wish",
    name: "Birthday & Anniversary Wishes",
    description: "Daily scan for contacts with birthdays or work anniversaries and send a personalised note.",
    category: "conversations",
    trigger: "schedule.daily",
    scheduleCron: "0 9 * * *",
    actions: [
      { type: "birthday_scan" },
      { type: "send_email", to: "contact", subject: "Happy Birthday {{contact.firstName}}! 🎉", body: "Hi {{contact.firstName}}, the team at {{tenant.name}} wishes you a wonderful birthday!", condition: "contact.birthday == today" },
      { type: "send_email", to: "contact", subject: "Happy {{anniversaryYears}} Year Anniversary!", body: "Hi {{contact.firstName}}, congratulations on {{anniversaryYears}} years with {{contact.company}}!", condition: "contact.startDate anniversary == today" },
      { type: "create_task", title: "Call {{contact.fullName}} for birthday", dueInHours: 8, priority: "low", condition: "contact.isKeyContact == true" },
    ],
  },
  {
    key: "weekly_pipeline_review",
    name: "Weekly Pipeline Review",
    description: "Every Monday, email the team a snapshot of pipeline changes, stuck deals, and forecast.",
    category: "reporting",
    trigger: "schedule.weekly",
    scheduleCron: "0 8 * * 1",
    actions: [
      { type: "pipeline_snapshot" },
      { type: "send_email", to: "team", subject: "Weekly Pipeline Review — {{date}}", body: "Team, here's this week's pipeline snapshot. Key changes: {{changes}}. Stuck deals: {{stuck}}. Forecast: {{forecast}}." },
      { type: "create_task", title: "Review pipeline with team", dueInHours: 4, priority: "high" },
    ],
  },
];

export function getTemplate(key: string): AutomationTemplate {
  const template = AUTOMATION_TEMPLATES.find((t) => t.key === key);
  if (!template) throw new ApiError(`Unknown automation template: ${key}`, 404);
  return template;
}

export async function installTemplate(tenantId: string, key: string, overrides?: { name?: string; timezone?: string }) {
  const template = getTemplate(key);
  const existing = await prisma.automation.findFirst({ where: { tenantId, templateKey: key } });
  if (existing) return existing;
  return prisma.automation.create({
    data: {
      tenantId,
      templateKey: template.key,
      name: overrides?.name ?? template.name,
      description: template.description,
      trigger: template.trigger,
      conditions: (template.conditions ?? {}) as Prisma.InputJsonValue,
      actions: template.actions as unknown as Prisma.InputJsonValue,
      scheduleCron: template.scheduleCron ?? null,
      timezone: overrides?.timezone ?? "UTC",
      isActive: true,
    },
  });
}

export async function installAllTemplates(tenantId: string, timezone = "UTC") {
  const installed = [];
  for (const template of AUTOMATION_TEMPLATES) {
    installed.push(await installTemplate(tenantId, template.key, { timezone }));
  }
  return installed;
}
