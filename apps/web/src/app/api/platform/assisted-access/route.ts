import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePlatformAuth, requirePlatformRole } from "@/lib/platform-auth";

export async function GET(req: NextRequest) {
  try {
    await requirePlatformAuth(req);
    
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    const status = searchParams.get("status");
    
    const where = status ? { status: status as any } : {};
    
    const [sessions, total] = await Promise.all([
      prisma.assistedAccessSession.findMany({
        skip,
        take: limit,
        orderBy: { grantedAt: "desc" },
        where,
        include: {
          request: { select: { id: true, clientEmail: true, clientTenantId: true } },
        },
      }),
      prisma.assistedAccessSession.count({ where }),
    ]);
    
    // Fetch staff info
    const staffIds = [...new Set(sessions.map(s => s.staffId))];
    const staff = await prisma.platformStaff.findMany({
      where: { id: { in: staffIds } },
      select: { id: true, email: true, name: true },
    });
    const staffMap = new Map(staff.map(s => [s.id, s]));
    
    return NextResponse.json({ 
      sessions: sessions.map(s => {
        const st = staffMap.get(s.staffId);
        return {
          id: s.id,
          clientTenantId: s.request?.clientTenantId || s.clientTenantId,
          staffId: s.staffId,
          requestId: s.requestId,
          clientEmail: s.request?.clientEmail || s.clientEmail,
          staffName: st?.name || st?.email || "Unknown",
          reason: s.reason,
          grantedAt: s.grantedAt.toISOString(),
          expiresAt: s.expiresAt.toISOString(),
          status: s.status,
          clientCanRevoke: s.clientCanRevoke,
        };
      }),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error("GET /api/platform/assisted-access error:", error);
    return NextResponse.json({ error: error.message || "Unauthorized" }, { status: error.status || 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requirePlatformAuth(req);
    
    const body = await req.json();
    const { clientId, reason } = body;
    
    if (!clientId || !reason) {
      return NextResponse.json({ error: "clientId and reason are required" }, { status: 400 });
    }
    
    const session = await requirePlatformAuth(req);
    let staff = await prisma.platformStaff.findUnique({ where: { id: session.user.id } });
    
    if (!staff) {
      staff = await prisma.platformStaff.create({
        data: {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name || session.user.email,
          passwordHash: "",
          roleId: "super_admin",
        },
      });
    }
    
    // Find tenant by client ID
    const tenant = await prisma.tenant.findUnique({ where: { slug: clientId } });
    
    if (!tenant) {
      return NextResponse.json({ error: `Tenant with client ID ${clientId} not found` }, { status: 404 });
    }
    
    // Create access request
    const request = await prisma.assistedAccessRequest.create({
      data: {
        clientTenantId: clientId,
        clientEmail: tenant.email,
        staffId: staff.id,
        reason,
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });
    
    // Log audit
    await prisma.platformAuditLog.create({
      data: {
        actorType: "staff",
        actorId: staff.id,
        actorName: staff.name || staff.email,
        action: "assisted_access_requested",
        entityType: "AssistedAccessRequest",
        entityId: request.id,
        metadata: { clientId, reason },
      },
    });
    
    return NextResponse.json({
      request: {
        id: request.id,
        clientId,
        staffId: staff.id,
        reason,
        status: request.status,
        createdAt: request.createdAt.toISOString(),
      },
    });
  } catch (error: any) {
    console.error("POST /api/platform/assisted-access error:", error);
    return NextResponse.json({ error: error.message || "Internal error" }, { status: error.status || 500 });
  }
}