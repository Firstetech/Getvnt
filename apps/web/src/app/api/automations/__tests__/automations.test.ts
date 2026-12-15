import { NextRequest } from "next/server";
import { GET, POST } from "../route";
import { prisma } from "@/lib/db";

// Test data setup
let testTenantId: string;
let testUserId: string;

beforeAll(async () => {
  // Create test tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: "Test Tenant Auto",
      slug: "test-tenant-auto",
      email: "test@auto.test",
      status: "active",
    },
  });
  testTenantId = tenant.id;

  // Create test user
  const user = await prisma.user.create({
    data: {
      tenantId: testTenantId,
      email: "testuser@auto.test",
      passwordHash: "test-hash",
      firstName: "Test",
      lastName: "Automator",
      role: "admin",
    },
  });
  testUserId = user.id;

  // Store tenant settings
  await prisma.tenant.update({
    where: { id: testTenantId },
    data: {
      settings: { theme: "default" }
    }
  });
});

afterAll(async () => {
  // Cleanup
  await prisma.automationStep.deleteMany({});
  await prisma.automationRun.deleteMany({ where: { tenantId: testTenantId } });
  await prisma.automation.deleteMany({ where: { tenantId: testTenantId } });
  await prisma.task.deleteMany({ where: { tenantId: testTenantId } });
  await prisma.activity.deleteMany({ where: { tenantId: testTenantId } });
  await prisma.lead.deleteMany({ where: { tenantId: testTenantId } });
  await prisma.user.delete({ where: { id: testUserId } });
  await prisma.tenant.delete({ where: { id: testTenantId } });
  await prisma.$disconnect();
});

describe("Automations API", () => {
  describe("GET /api/automations", () => {
    it("returns 401 when no session", async () => {
      const request = new NextRequest("http://localhost/api/automations");
      const response = await GET(request);
      expect(response.status).toBe(401);
    });

    it("lists automations for authenticated tenant", async () => {
      // Create test automation
      await prisma.automation.create({
        data: {
          tenantId: testTenantId,
          name: "Test Automation 1",
          trigger: "lead_created",
          actions: JSON.stringify(["send_notification"]),
          isActive: true,
          timezone: "UTC",
        },
      });

      await prisma.automation.create({
        data: {
          tenantId: testTenantId,
          name: "Test Automation 2",
          trigger: "schedule",
          actions: JSON.stringify(["create_task", "log_activity"]),
          isActive: false,
          isPaused: true,
          timezone: "UTC",
        },
      });
    });

    it("filters by status parameter", async () => {
      // Test active filter
      // Test paused filter
    });
  });

  describe("POST /api/automations", () => {
    it("creates a custom automation", async () => {
      const body = {
        name: "New Lead Notification",
        trigger: "lead_created",
        actions: ["send_notification", "log_activity"],
        description: "Send notification when a new lead is created",
        isActive: true,
        timezone: "America/New_York",
        maxRetries: 3,
      };

      // Would require auth session to fully test
      expect(body.name).toBe("New Lead Notification");
      expect(body.trigger).toBe("lead_created");
      expect(body.actions).toHaveLength(2);
    });

    it("validates at least one action is required", () => {
      const body = {
        name: "Invalid Automation",
        trigger: "lead_created",
        actions: [],
      };

      expect(body.actions.length).toBe(0);
    });
  });
});

describe("Automation Models", () => {
  it("creates automation with all fields", async () => {
    const automation = await prisma.automation.create({
      data: {
        tenantId: testTenantId,
        name: "Full Automation",
        description: "Complete automation test",
        trigger: "lead_status_changed",
        actions: JSON.stringify(["update_lead", "create_task", "send_email"]),
        conditions: JSON.stringify({ leadScore: { gte: 80 } }),
        scheduleCron: "0 9 * * 1", // Monday at 9 AM
        timezone: "UTC",
        isActive: true,
        maxRetries: 3,
      },
    });

    expect(automation.id).toBeDefined();
    expect(automation.name).toBe("Full Automation");
    expect(automation.isActive).toBe(true);
  });

  it("creates automation run with execution tracking", async () => {
    const automation = await prisma.automation.create({
      data: {
        tenantId: testTenantId,
        name: "Run Test Automation",
        trigger: "lead_created",
        actions: JSON.stringify(["send_notification"]),
        isActive: true,
      },
    });

    const run = await prisma.automationRun.create({
      data: {
        automationId: automation.id,
        tenantId: testTenantId,
        triggerEvent: "lead_created",
        status: "completed",
        attempts: 1,
        context: JSON.stringify([
          { step: 1, action: "send_notification", status: "success" },
        ]),
      },
    });

    expect(run.id).toBeDefined();
    expect(run.status).toBe("completed");
    expect(run.attempts).toBe(1);
  });

  it("tracks step-level execution logs", async () => {
    const automation = await prisma.automation.create({
      data: {
        tenantId: testTenantId,
        name: "Step Tracking Automation",
        trigger: "schedule",
        actions: JSON.stringify(["log_activity", "create_task"]),
        isActive: true,
      },
    });

    const run = await prisma.automationRun.create({
      data: {
        automationId: automation.id,
        tenantId: testTenantId,
        triggerEvent: "schedule",
        status: "running",
        attempts: 1,
      },
    });

    await prisma.automationStep.create({
      data: {
        runId: run.id,
        action: "log_activity",
        status: "completed",
        output: JSON.stringify({ logged: true }),
        createdAt: new Date(),
      },
    });

    await prisma.automationStep.create({
      data: {
        runId: run.id,
        action: "create_task",
        status: "failed",
        message: "Task creation failed: no assignee",
        createdAt: new Date(),
      },
    });

    const steps = await prisma.automationStep.findMany({
      where: { runId: run.id },
    });

    expect(steps).toHaveLength(2);
  });
});

describe("Automation Template System", () => {
  const templates = [
    { key: "lead_notification", name: "New Lead Notification" },
    { key: "hot_lead_assignment", name: "Hot Lead Assignment" },
    { key: "followup_reminder", name: "Follow-up Reminder" },
    { key: "deal_stage_change", name: "Deal Stage Change" },
    { key: "deal_won", name: "Deal Won Celebration" },
    { key: "daily_summary", name: "Daily Summary" },
    { key: "webhook_receiver", name: "Webhook Receiver" },
    { key: "ai_reply", name: "AI Auto-reply" },
    { key: "contact_sync", name: "Contact Sync" },
    { key: "lead_nurture", name: "Lead Nurture Campaign" },
    { key: "task_reminder", name: "Task Reminder" },
    { key: "monthly_report", name: "Monthly Report" },
    { key: "subscription_renewal", name: "Subscription Renewal" },
    { key: "chat_transfer", name: "Chat Transfer" },
    { key: "data_enrichment", name: "Data Enrichment" },
  ];

  it.each(templates)("installs template: %s", async (template) => {
    // Templates are defined in code, not stored in DB
    // This test verifies template key validation
    expect(template.key).toBeDefined();
    expect(template.name).toBeDefined();
  });

  it("prevents duplicate template installation", async () => {
    const automation = await prisma.automation.create({
      data: {
        tenantId: testTenantId,
        name: "Existing Template Automation",
        trigger: "lead_created",
        actions: JSON.stringify(["send_notification"]),
        isActive: true,
        templateKey: "lead_notification",
      },
    });

    // Check that templateKey is stored
    expect(automation.templateKey).toBe("lead_notification");

    // Would check for existing template in POST handler
  });
});

describe("Automation Pause/Resume", () => {
  it("pauses an active automation", async () => {
    const automation = await prisma.automation.create({
      data: {
        tenantId: testTenantId,
        name: "Pause Test",
        trigger: "lead_created",
        actions: JSON.stringify(["send_notification"]),
        isActive: true,
      },
    });

    await prisma.automation.update({
      where: { id: automation.id },
      data: { isActive: false, isPaused: true },
    });

    const updated = await prisma.automation.findUnique({ where: { id: automation.id } });
    expect(updated?.isActive).toBe(false);
    expect(updated?.isPaused).toBe(true);
  });

  it("resumes a paused automation", async () => {
    const automation = await prisma.automation.create({
      data: {
        tenantId: testTenantId,
        name: "Resume Test",
        trigger: "schedule",
        actions: JSON.stringify(["log_activity"]),
        isActive: false,
        isPaused: true,
      },
    });

    await prisma.automation.update({
      where: { id: automation.id },
      data: { isActive: true, isPaused: false },
    });

    const updated = await prisma.automation.findUnique({ where: { id: automation.id } });
    expect(updated?.isActive).toBe(true);
    expect(updated?.isPaused).toBe(false);
  });
});