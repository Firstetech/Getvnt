import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { encryptJson } from "../src/lib/crypto";

const prisma = new PrismaClient();
const scryptAsync = promisify(scrypt);

// Must match src/lib/crypto.ts so seeded users can actually sign in.
async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

async function main() {
  console.log("🌱 Seeding database...");

  // Clear existing data (in reverse order due to FK constraints)
  await prisma.auditLog.deleteMany();
  await prisma.usageCounter.deleteMany();
  await prisma.billingEvent.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.aiUsage.deleteMany();
  await prisma.knowledgeDocument.deleteMany();
  await prisma.aiConfig.deleteMany();
  await prisma.integration.deleteMany();
  await prisma.webhookEndpoint.deleteMany();
  await prisma.optOut.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.invite.deleteMany();
  await prisma.assignmentRule.deleteMany();
  await prisma.task.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.automationStep.deleteMany();
  await prisma.automationRun.deleteMany();
  await prisma.automation.deleteMany();
  await prisma.pipelineStage.deleteMany();
  await prisma.pipeline.deleteMany();
  await prisma.leadStageConfig.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.company.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.session.deleteMany();
  await prisma.ownerSession.deleteMany();
  await prisma.owner.deleteMany();
  await prisma.user.deleteMany({});
  await prisma.plan.deleteMany({});
  await prisma.tenant.deleteMany({});

  // Create default plans
  const starterPlan = await prisma.plan.create({
    data: {
      key: "starter",
      name: "Starter",
      description: "Starter plan for small businesses",
      price: 29,
      currency: "USD",
      interval: "monthly",
      maxUsers: 5,
      maxContacts: 500,
      maxLeads: 1000,
      maxAutomations: 3,
      maxAiRequests: 200,
      isActive: true,
      entitlements: { automations: true, ai: false, conversations: true, integrations: false, api: false, webhooks: false, analytics: true },
    },
  });

  const growthPlan = await prisma.plan.create({
    data: {
      key: "growth",
      name: "Growth",
      description: "Growth plan for growing teams",
      price: 79,
      currency: "USD",
      interval: "monthly",
      maxUsers: 25,
      maxContacts: 5000,
      maxLeads: 10000,
      maxAutomations: 10,
      maxAiRequests: 2000,
      isActive: true,
      entitlements: { automations: true, ai: true, conversations: true, integrations: true, api: true, webhooks: true, analytics: true },
    },
  });

  // Create Tenant 1: "Acme Corp"
  const tenant1 = await prisma.tenant.create({
    data: {
      name: "Acme Corp",
      slug: "acme-corp",
      email: "hello@acme-corp.com",
      status: "active",
      planId: growthPlan.id,
      currency: "USD",
      timezone: "America/New_York",
    },
  });

  // Create Tenant 2: "Tech Solutions Inc"
  const tenant2 = await prisma.tenant.create({
    data: {
      name: "Tech Solutions Inc",
      slug: "tech-solutions",
      email: "contact@tech-solutions.io",
      status: "active",
      planId: starterPlan.id,
      currency: "USD",
      timezone: "Europe/London",
    },
  });

  // Create users for Tenant 1
  const owner1 = await prisma.user.create({
    data: {
      tenantId: tenant1.id,
      email: "admin@acme-corp.com",
      passwordHash: await hashPassword("password123"),
      firstName: "Sarah",
      lastName: "Johnson",
      role: "owner",
      status: "active",
    },
  });

  const salesRep1 = await prisma.user.create({
    data: {
      tenantId: tenant1.id,
      email: "mike.rodriguez@acme-corp.com",
      passwordHash: await hashPassword("password123"),
      firstName: "Mike",
      lastName: "Rodriguez",
      role: "sales_rep",
      status: "active",
    },
  });

  // Create users for Tenant 2
  const owner2 = await prisma.user.create({
    data: {
      tenantId: tenant2.id,
      email: "alex@tech-solutions.io",
      passwordHash: await hashPassword("password123"),
      firstName: "Alex",
      lastName: "Chen",
      role: "owner",
      status: "active",
    },
  });

  const salesRep2 = await prisma.user.create({
    data: {
      tenantId: tenant2.id,
      email: "emma.thomas@tech-solutions.io",
      passwordHash: await hashPassword("password123"),
      firstName: "Emma",
      lastName: "Thomas",
      role: "sales_rep",
      status: "active",
    },
  });

  // Create companies for Tenant 1
  const company1 = await prisma.company.create({
    data: {
      tenantId: tenant1.id,
      name: "Acme Corp",
      domain: "acme-corp.com",
      website: "https://acme-corp.com",
      industry: "Manufacturing",
      size: "100-500",
    },
  });

  const company2 = await prisma.company.create({
    data: {
      tenantId: tenant1.id,
      name: "Tech Solutions",
      domain: "tech-solutions.io",
      website: "https://tech-solutions.io",
      industry: "Software",
      size: "10-50",
    },
  });

  // Create contacts for Tenant 1
  const contact1 = await prisma.contact.create({
    data: {
      tenantId: tenant1.id,
      firstName: "John",
      lastName: "Doe",
      email: "john.doe@acme-corp.com",
      phone: "+1-555-0100",
      companyId: company1.id,
      companyName: "Acme Corp",
      jobTitle: "CEO",
      status: "customer",
    },
  });

  const contact2 = await prisma.contact.create({
    data: {
      tenantId: tenant1.id,
      firstName: "Jane",
      lastName: "Smith",
      email: "jane.s@tech-solutions.io",
      phone: "+1-555-0200",
      companyId: company2.id,
      companyName: "Tech Solutions",
      jobTitle: "CTO",
      status: "prospect",
    },
  });

  const contact3 = await prisma.contact.create({
    data: {
      tenantId: tenant1.id,
      firstName: "David",
      lastName: "Wilson",
      email: "david.w@global-systems.com",
      phone: "+1-555-0300",
      jobTitle: "Sales Manager",
      status: "lead",
    },
  });

  // Create contacts for Tenant 2
  await prisma.contact.createMany({
    data: [
      {
        tenantId: tenant2.id,
        firstName: "Robert",
        lastName: "Brown",
        email: "robert.b@innovate-labs.com",
        phone: "+44-20-7946-0958",
        jobTitle: "Founder",
        status: "prospect",
      },
      {
        tenantId: tenant2.id,
        firstName: "Lisa",
        lastName: "Anderson",
        email: "lisa.a@startup.io",
        phone: "+44-20-7946-0959",
        jobTitle: "Head of Product",
        status: "customer",
      },
    ],
  });

  // Create leads for Tenant 1
  await prisma.lead.createMany({
    data: [
      {
        tenantId: tenant1.id,
        fullName: "John Doe",
        email: "john.doe@acme-corp.com",
        phone: "+1-555-0100",
        company: "Acme Corp",
        jobTitle: "CEO",
        leadSource: "website",
        leadStatus: "qualified",
        leadScore: 85,
        qualificationCategory: "hot",
        value: 50000,
        currency: "USD",
        ownerId: owner1.id,
      },
      {
        tenantId: tenant1.id,
        fullName: "Jane Smith",
        email: "jane.s@tech-solutions.io",
        phone: "+1-555-0200",
        company: "Tech Solutions",
        jobTitle: "CTO",
        leadSource: "email",
        leadStatus: "contacted",
        leadScore: 72,
        qualificationCategory: "warm",
        value: 35000,
        currency: "USD",
        ownerId: owner1.id,
      },
      {
        tenantId: tenant1.id,
        fullName: "David Wilson",
        email: "david.w@global-systems.com",
        phone: "+1-555-0300",
        company: "Global Systems",
        jobTitle: "Sales Manager",
        leadSource: "linkedin",
        leadStatus: "new",
        leadScore: 45,
        qualificationCategory: "cold",
        value: 25000,
        currency: "USD",
        ownerId: salesRep1.id,
      },
    ],
  });

  // Create leads for Tenant 2
  await prisma.lead.createMany({
    data: [
      {
        tenantId: tenant2.id,
        fullName: "Robert Brown",
        email: "robert.b@innovate-labs.com",
        phone: "+44-20-7946-0958",
        company: "Innovate Labs",
        jobTitle: "Founder",
        leadSource: "website",
        leadStatus: "new",
        leadScore: 68,
        qualificationCategory: "warm",
        value: 75000,
        currency: "USD",
        ownerId: owner2.id,
      },
      {
        tenantId: tenant2.id,
        fullName: "Lisa Anderson",
        email: "lisa.a@startup.io",
        company: "Startup.io",
        jobTitle: "Head of Product",
        leadSource: "referral",
        leadStatus: "qualified",
        leadScore: 90,
        qualificationCategory: "hot",
        value: 100000,
        currency: "USD",
        ownerId: owner2.id,
      },
    ],
  });

  // Create pipelines for Tenant 1
  const pipeline1 = await prisma.pipeline.create({
    data: {
      tenantId: tenant1.id,
      name: "Default Sales Pipeline",
      isDefault: true,
    },
  });

  await prisma.pipeline.create({
    data: {
      tenantId: tenant1.id,
      name: "Enterprise Sales Pipeline",
      isDefault: false,
    },
  });

  // Create pipeline stages (deal stages) for Tenant 1
  await prisma.pipelineStage.createMany({
    data: [
      { pipelineId: pipeline1.id, name: "Prospecting", key: "prospecting", probability: 10, order: 1 },
      { pipelineId: pipeline1.id, name: "Qualified", key: "qualified", probability: 25, order: 2 },
      { pipelineId: pipeline1.id, name: "Proposal", key: "proposal", probability: 50, order: 3 },
      { pipelineId: pipeline1.id, name: "Negotiation", key: "negotiation", probability: 75, order: 4 },
      { pipelineId: pipeline1.id, name: "Closed Won", key: "closed_won", probability: 100, order: 5, isClosedWon: true },
      { pipelineId: pipeline1.id, name: "Closed Lost", key: "closed_lost", probability: 0, order: 6, isClosedLost: true },
    ],
  });

  // Create lead stages for Tenant 1
  await prisma.leadStageConfig.createMany({
    data: [
      { tenantId: tenant1.id, key: "new", label: "New", order: 1 },
      { tenantId: tenant1.id, key: "contacted", label: "Contacted", order: 2 },
      { tenantId: tenant1.id, key: "qualified", label: "Qualified", order: 3 },
      { tenantId: tenant1.id, key: "proposal", label: "Proposal", order: 4 },
      { tenantId: tenant1.id, key: "closed_won", label: "Closed Won", order: 5, isWon: true },
      { tenantId: tenant1.id, key: "closed_lost", label: "Closed Lost", order: 6, isLost: true },
    ],
  });

  // Create companies for Tenant 2
  await prisma.company.create({
    data: {
      tenantId: tenant2.id,
      name: "Innovate Labs",
      domain: "innovate-labs.com",
      website: "https://innovate-labs.com",
      industry: "Tech",
      size: "10-50",
    },
  });

  // Create leads with deals for Tenant 1
  const lead1 = await prisma.lead.findFirst({ where: { tenantId: tenant1.id, email: "john.doe@acme-corp.com" } });

  await prisma.deal.create({
    data: {
      tenantId: tenant1.id,
      name: "Acme Corp Enterprise Deal",
      value: 45000,
      currency: "USD",
      probability: 75,
      pipelineId: pipeline1.id,
      stageId: (await prisma.pipelineStage.findFirst({ where: { pipelineId: pipeline1.id, key: "negotiation" } }))!.id,
      contactId: contact1.id,
      leadId: lead1!.id,
      closeDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  // Create activities for Tenant 1
  await prisma.activity.createMany({
    data: [
      {
        tenantId: tenant1.id,
        type: "call",
        subject: "Initial call with John Doe",
        description: "Discussed CRM requirements and timeline",
        scheduledAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        completedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        duration: 30,
      },
      {
        tenantId: tenant1.id,
        type: "email",
        subject: "Follow-up email to Jane Smith",
        description: "Sent proposal for Q1 integration",
        scheduledAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      },
      {
        tenantId: tenant1.id,
        type: "meeting",
        subject: "Deal review meeting",
        description: "Review Acme Corp deal progress",
        scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  // Create tasks for Tenant 1
  await prisma.task.createMany({
    data: [
      {
        tenantId: tenant1.id,
        title: "Follow up with David Wilson",
        description: "Call about Global Systems partnership",
        dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        priority: "high",
        status: "open",
        assigneeId: salesRep1.id,
      },
      {
        tenantId: tenant1.id,
        title: "Send contract to Acme Corp",
        description: "Prepare and send final contract",
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        priority: "medium",
        status: "open",
        assigneeId: owner1.id,
      },
    ],
  });

  // Create conversations for Tenant 1
  await prisma.conversation.createMany({
    data: [
      {
        tenantId: tenant1.id,
        channel: "website",
        subject: "Live chat inquiry about pricing",
        status: "closed",
        priority: "high",
        leadId: lead1!.id,
        assignedToId: salesRep1.id,
        aiHandled: true,
        lastMessageAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        closedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      },
      {
        tenantId: tenant1.id,
        channel: "whatsapp",
        subject: "Order status inquiry",
        status: "open",
        priority: "normal",
        leadId: lead1!.id,
        assignedToId: salesRep1.id,
        aiHandled: false,
        lastMessageAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
      },
    ],
  });

  // Create messages for conversations
  const conversations = await prisma.conversation.findMany({ where: { tenantId: tenant1.id } });

  for (const conv of conversations) {
    await prisma.message.createMany({
      data: [
        {
          conversationId: conv.id,
          direction: "incoming",
          senderType: "customer",
          content: "Hello, I have a question about your pricing plans.",
          contentType: "text",
        },
        {
          conversationId: conv.id,
          direction: "outgoing",
          senderType: "agent",
          content: "Hi there! I'd be happy to help you with pricing. Let me connect you with our sales team.",
          contentType: "text",
        },
      ],
    });
  }

  // Create automations for Tenant 1
  await prisma.automation.createMany({
    data: [
      {
        tenantId: tenant1.id,
        name: "New Lead Notification",
        description: "Send notification when a new lead is created",
        trigger: "lead_created",
        actions: ["send_notification"],
        isActive: true,
        timezone: "America/New_York",
        maxRetries: 3,
      },
      {
        tenantId: tenant1.id,
        name: "Follow-up Reminder",
        description: "Create follow-up tasks for unassigned leads",
        trigger: "no_activity",
        actions: ["create_task", "log_activity"],
        isActive: true,
        timezone: "America/New_York",
        maxRetries: 2,
      },
    ],
  });

  // Create automation runs (execution history)
  const automations = await prisma.automation.findMany({ where: { tenantId: tenant1.id } });

  for (const auto of automations) {
    const run = await prisma.automationRun.create({
      data: {
        automationId: auto.id,
        tenantId: tenant1.id,
        status: "completed",
        triggerEvent: auto.trigger,
        attempts: 1,
        startedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        finishedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000 - 5000),
      },
    });

    await prisma.automationStep.create({
      data: {
        runId: run.id,
        action: typeof auto.actions === 'string' ? auto.actions : JSON.stringify(auto.actions),
        status: "completed",
        output: JSON.stringify({ success: true }),
        createdAt: new Date(),
      },
    });
  }

  // Create subscriptions
  await prisma.subscription.create({
    data: {
      tenantId: tenant1.id,
      planId: growthPlan.id,
      status: "active",
      currentPeriodStart: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      currentPeriodEnd: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.subscription.create({
    data: {
      tenantId: tenant2.id,
      planId: starterPlan.id,
      status: "active",
      currentPeriodStart: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      currentPeriodEnd: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
    },
  });

  // Create AI config for Tenant 1
  await prisma.aiConfig.create({
    data: {
      tenantId: tenant1.id,
      enabled: true,
      businessName: "Acme Corp AI Assistant",
      businessProfile: "We are a B2B software company specializing in CRM solutions",
      tone: "professional",
      instructions: "You are a helpful AI assistant for sales teams. Help qualify leads and respond to customer inquiries.",
      handoverEnabled: true,
      provider: "auto",
    },
  });

  // Create a website integration with a public API key so /api/public/leads works out of the box
  await prisma.integration.create({
    data: {
      tenantId: tenant1.id,
      provider: "website",
      name: "Website Chat & Forms",
      config: encryptJson({ allowedOrigins: "*", apiKey: "test-website-key-123" }),
      status: "connected",
      isActive: true,
    },
  });

  // Create SaaS Owner account
  const saasOwner = await prisma.owner.create({
    data: {
      email: "admin@getvnt.com",
      passwordHash: await hashPassword("admin123"),
      name: "GETVNT Platform Admin",
      role: "super_admin",
      status: "active",
    },
  });

  // Create default AI provider (OpenAI)
  const defaultAiProvider = await prisma.aiProvider.create({
    data: {
      provider: "openai",
      label: "OpenAI GPT-4",
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-4",
      maxTokens: 8192,
      temperature: 0.7,
      isActive: true,
      isDefault: true,
    },
  });

  // Create default API key for platform owner
  const platformApiKey = await prisma.platformApiKey.create({
    data: {
      name: "Platform Admin Key",
      prefix: "sk_live_",
      keyHash: "hashed_platform_api_key_placeholder",
      scopes: ["platform:admin"],
      createdById: saasOwner.id,
    },
  });

  // Create default platform webhook for health checks
  const platformWebhook = await prisma.platformWebhook.create({
    data: {
      name: "Health Check Webhook",
      url: "https://health.getvnt.com/webhook/health-check",
      secretEnc: "encrypted_webhook_secret_placeholder",
      events: ["system.health", "system.alert"],
      isActive: true,
    },
  });

  // Create platform configurations
  await prisma.platformConfig.createMany({
    data: [
      { category: "email", key: "smtp_host", value: "smtp.getvnt.com" },
      { category: "email", key: "smtp_port", value: 587 },
      { category: "email", key: "from_address", value: "noreply@getvnt.com" },
      { category: "security", key: "max_login_attempts", value: 5 },
      { category: "security", key: "session_timeout", value: 3600 },
      { category: "billing", key: "currency_default", value: "USD" },
      { category: "billing", key: "tax_enabled", value: false },
      { category: "notifications", key: "daily_digest", value: true },
      { category: "ai", key: "rate_limit", value: 100 },
      { category: "crm", key: "lead_auto_assign", value: true },
    ],
  });

  // Create announcements
  await prisma.announcement.create({
    data: {
      title: "Welcome to GETVNT Platform",
      body: "Your SaaS platform is ready! Start building your customer relationships.",
      level: "info",
      audience: "all",
      status: "published",
      publishAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.announcement.create({
    data: {
      title: "New AI Assistant Available",
      body: "You can now enable AI assistants for your tenants with advanced natural language capabilities.",
      level: "success",
      audience: "all",
      status: "draft",
    },
  });

  // Create support tickets
  const supportTicket = await prisma.supportTicket.create({
    data: {
      tenantId: tenant1.id,
      requesterEmail: "admin@acme-corp.com",
      requesterName: "Sarah Johnson",
      subject: "Need help setting up integrations",
      body: "Hi, I'm having trouble connecting our CRM. Can you help?",
      priority: "normal",
      status: "open",
    },
  });

  // Create support ticket message
  await prisma.supportTicketMessage.create({
    data: {
      ticketId: supportTicket.id,
      authorType: "owner",
      authorId: saasOwner.id,
      body: "Hello! I'd be happy to help you set up your integrations. Let me check your account settings.",
      isInternal: false,
    },
  });

  // Create email logs
  await prisma.emailLog.createMany({
    data: [
      {
        tenantId: tenant1.id,
        to: "mike.rodriguez@acme-corp.com",
        subject: "Welcome to Acme Corp CRM",
        template: "welcome",
        status: "sent",
        provider: "smtp",
      },
      {
        tenantId: tenant2.id,
        to: "alex@tech-solutions.io",
        subject: "Your account is ready",
        template: "onboarding",
        status: "sent",
        provider: "smtp",
      },
    ],
  });

  // Create backup jobs
  await prisma.backupJob.create({
    data: {
      type: "scheduled",
      scope: "logical",
      status: "completed",
      fileName: `backup-${new Date().toISOString().split('T')[0]}.dmp`,
      sizeBytes: 1024 * 1024 * 50, // 50MB
      recordCounts: { tenants: 2, users: 6, leads: 7, deals: 1 },
      startedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 30000),
      createdById: saasOwner.id,
    },
  });

  // Create enterprise deployment (demo entry)
  await prisma.enterpriseDeployment.create({
    data: {
      name: "GETVNT Demo Deployment",
      mode: "shared",
      region: "us-east-1",
      hostname: "demo.getvnt.com",
      status: "active",
      notes: "Demo/staging instance",
      createdAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
    },
  });

  // Create health snapshots
  await prisma.healthSnapshot.createMany({
    data: [
      {
        service: "database",
        status: "ok",
        latencyMs: 45,
        detail: "PostgreSQL connection healthy",
        checkedAt: new Date(Date.now() - 5 * 60 * 1000),
      },
      {
        service: "api",
        status: "ok",
        latencyMs: 12,
        detail: "Response time normal",
        checkedAt: new Date(Date.now() - 5 * 60 * 1000),
      },
      {
        service: "cache",
        status: "degraded",
        latencyMs: 150,
        detail: "Redis cache experiencing high latency",
        checkedAt: new Date(Date.now() - 2 * 60 * 1000),
      },
      {
        service: "ai_provider",
        status: "ok",
        latencyMs: 320,
        detail: "OpenAI GPT-4 responding normally",
        checkedAt: new Date(Date.now() - 1 * 60 * 1000),
      },
    ],
  });

  console.log("✅ Seed data created successfully!");
  console.log(`   - Plans: 2 (${starterPlan.name}, ${growthPlan.name})`);
  console.log(`   - Tenants: 2 (${tenant1.name}, ${tenant2.name})`);
  console.log(`   - SaaS Owner: ${saasOwner.email}`);
  console.log(`   - Users: 4 (${owner1.email}, ${salesRep1.email}, ${owner2.email}, ${salesRep2.email})`);
  console.log(`   - Contacts: 5`);
  console.log(`   - Companies: 3`);
  console.log(`   - Leads: 5`);
  console.log(`   - Deals: 1`);
  console.log(`   - Activities: 3`);
  console.log(`   - Tasks: 2`);
  console.log(`   - Conversations: 2`);
  console.log(`   - Messages: 4`);
  console.log(`   - Automations: 2`);
  console.log(`   - Automation Runs: 2`);
  console.log(`   - Subscriptions: 2`);
  console.log(`   - Integrations: 1 (website API key: test-website-key-123)`);
  console.log(`   - AI Providers: 1 (${defaultAiProvider.provider})`);
  console.log(`   - Platform API Keys: 1 (${platformApiKey.name})`);
  console.log(`   - Platform Webhooks: 1 (${platformWebhook.name})`);
  console.log(`   - Platform Configs: 10`);
  console.log(`   - Announcements: 2`);
  console.log(`   - Support Tickets: 1`);
  console.log(`   - Email Logs: 2`);
  console.log(`   - Backup Jobs: 1`);
  console.log(`   - Enterprise Deployments: 1`);
  console.log(`   - Health Snapshots: 4`);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });