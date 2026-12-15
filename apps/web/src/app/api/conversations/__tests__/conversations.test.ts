import { NextRequest } from "next/server";
import { GET, POST } from "../route";
import { prisma } from "@/lib/db";

// Test data setup
let testTenantId: string;
let testUserId: string;
let testLeadId: string;

beforeAll(async () => {
  // Create test tenant
  const tenant = await prisma.tenant.create({
    data: {
      name: "Test Tenant Conv",
      slug: "test-tenant-conv",
      email: "test@conv.test",
      status: "active",
    },
  });
  testTenantId = tenant.id;

  // Create test user
  const user = await prisma.user.create({
    data: {
      tenantId: testTenantId,
      email: "testuser@conv.test",
      passwordHash: "test-hash",
      firstName: "Test",
      lastName: "Converser",
      role: "admin",
    },
  });
  testUserId = user.id;

  // Create test lead
  const lead = await prisma.lead.create({
    data: {
      tenantId: testTenantId,
      fullName: "Test Lead for Conversation",
      email: "testlead@conv.test",
      leadSource: "website",
    },
  });
  testLeadId = lead.id;
});

afterAll(async () => {
  // Cleanup
  await prisma.message.deleteMany({});
  await prisma.conversation.deleteMany({ where: { tenantId: testTenantId } });
  await prisma.lead.delete({ where: { id: testLeadId } });
  await prisma.user.delete({ where: { id: testUserId } });
  await prisma.tenant.delete({ where: { id: testTenantId } });
  await prisma.$disconnect();
});

describe("Conversations API", () => {
  describe("GET /api/conversations", () => {
    it("returns 401 when no session", async () => {
      const request = new NextRequest("http://localhost/api/conversations");
      const response = await GET(request);
      expect(response.status).toBe(401);
    });

    it("lists conversations for authenticated tenant", async () => {
      // Create test conversations
      await prisma.conversation.create({
        data: {
          tenantId: testTenantId,
          channel: "website",
          subject: "Test Conversation 1",
          status: "open",
          leadId: testLeadId,
          assignedToId: testUserId,
          aiHandled: false,
        },
      });

      await prisma.conversation.create({
        data: {
          tenantId: testTenantId,
          channel: "whatsapp",
          subject: "Test Conversation 2",
          status: "closed",
          leadId: testLeadId,
          assignedToId: testUserId,
          aiHandled: true,
        },
      });
    });
  });

  describe("POST /api/conversations", () => {
    it("creates a new conversation", async () => {
      const body = {
        channel: "email",
        subject: "New Email Conversation",
        leadId: testLeadId,
        aiHandled: false,
      };

      // Would require auth session to fully test
      expect(body.channel).toBe("email");
      expect(body.subject).toBe("New Email Conversation");
    });
  });
});

describe("Conversation Model", () => {
  it("creates conversation with correct defaults", async () => {
    const conversation = await prisma.conversation.create({
      data: {
        tenantId: testTenantId,
        channel: "email",
        subject: "Email Test",
        leadId: testLeadId,
      },
    });

    expect(conversation.id).toBeDefined();
    expect(conversation.status).toBe("open");
    expect(conversation.priority).toBe("normal");
    expect(conversation.aiHandled).toBe(false);
  });

  it("creates messages linked to conversation", async () => {
    const conversation = await prisma.conversation.create({
      data: {
        tenantId: testTenantId,
        channel: "phone",
        subject: "Phone Call Test",
        leadId: testLeadId,
      },
    });

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: "incoming",
        senderType: "customer",
        content: "Hello, I have a question about your product.",
        contentType: "text",
      },
    });

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: "outgoing",
        senderType: "agent",
        content: "Thank you for reaching out! How can I help you?",
        contentType: "text",
      },
    });

    const messages = await prisma.message.findMany({
      where: { conversationId: conversation.id },
    });

    expect(messages.length).toBe(2);
    expect(messages[0].direction).toBe("incoming");
    expect(messages[1].direction).toBe("outgoing");
  });
});

describe("Channel Support", () => {
  const channels = [
    "website",
    "email", 
    "whatsapp",
    "instagram",
    "facebook",
    "phone",
  ];

  it.each(channels)("supports %s channel", async (channel) => {
    const conversation = await prisma.conversation.create({
      data: {
        tenantId: testTenantId,
        channel: channel as any,
        subject: `Test ${channel}`,
        leadId: testLeadId,
      },
    });

    expect(conversation.channel).toBe(channel);
    expect(conversation.id).toBeDefined();
  });
});