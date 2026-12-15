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
    
    const [codes, total] = await Promise.all([
      prisma.verificationCode.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          staff: { select: { id: true, email: true, name: true } },
        },
      }),
      prisma.verificationCode.count(),
    ]);
    
    return NextResponse.json({ 
      codes: codes.map(c => ({
        id: c.id,
        code: c.code,
        clientId: c.clientId,
        staffId: c.staff?.id || "Unknown",
        requestId: c.requestId,
        expiresAt: c.expiresAt.toISOString(),
        used: c.used,
        createdAt: c.createdAt.toISOString(),
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    console.error("GET /api/platform/verification-codes error:", error);
    return NextResponse.json({ error: error.message || "Unauthorized" }, { status: error.status || 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requirePlatformRole(req, "super_admin");
    
    const body = await req.json();
    const { clientId, reason } = body;
    
    if (!clientId || !reason) {
      return NextResponse.json({ error: "clientId and reason are required" }, { status: 400 });
    }
    
    // Find or create staff member for the current platform user
    const session = await requirePlatformAuth(req);
    let staff = await prisma.platformStaff.findUnique({ where: { id: session.user.id } });
    
    if (!staff) {
      staff = await prisma.platformStaff.create({
        data: {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name || session.user.email,
          passwordHash: "", // Will be set when they set a password
          roleId: "super_admin",
        },
      });
    }
    
    // Generate verification code
    const code = `VC-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    
    // Create verification code
    const verificationCode = await prisma.verificationCode.create({
      data: {
        code,
        clientId,
        staffId: staff.id,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        used: false,
      },
    });
    
    // Log audit
    await prisma.platformAuditLog.create({
      data: {
        actorType: "staff",
        actorId: staff.id,
        actorName: staff.name || staff.email,
        action: "verification_code_created",
        entityType: "VerificationCode",
        entityId: verificationCode.id,
        metadata: { code, clientId, reason },
      },
    });
    
    return NextResponse.json({
      code: {
        id: verificationCode.id,
        code: verificationCode.code,
        clientId,
        staffId: staff.id,
        requestId: verificationCode.requestId,
        expiresAt: verificationCode.expiresAt.toISOString(),
        used: verificationCode.used,
        createdAt: verificationCode.createdAt.toISOString(),
      },
    });
  } catch (error: any) {
    console.error("POST /api/platform/verification-codes error:", error);
    return NextResponse.json({ error: error.message || "Internal error" }, { status: error.status || 500 });
  }
}