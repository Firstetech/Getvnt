import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePlatformAuth, requirePlatformRole } from "@/lib/platform-auth";

export async function GET(req: NextRequest) {
  try {
    await requirePlatformAuth(req);
    
    const staff = await prisma.platformStaff.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        role: { include: { permissions: true } },
      },
    });
    
    return NextResponse.json({ 
      staff: staff.map(s => ({
        id: s.id,
        email: s.email,
        name: s.name,
        role: s.role?.name || "none",
        roleId: s.roleId,
        status: s.status,
        lastLoginAt: s.lastLoginAt?.toISOString() || null,
        createdAt: s.createdAt.toISOString(),
        permissions: s.role?.permissions.map(p => p.permission) || [],
      })),
    });
  } catch (error: any) {
    console.error("GET /api/platform/staff error:", error);
    return NextResponse.json({ error: error.message || "Unauthorized" }, { status: error.status || 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await requirePlatformRole(req, "super_admin");
    
    const body = await req.json();
    const { email, name, roleId } = body;
    
    if (!email || !roleId) {
      return NextResponse.json({ error: "email and roleId are required" }, { status: 400 });
    }
    
    const session = await requirePlatformAuth(req);
    let currentStaff = await prisma.platformStaff.findUnique({ where: { id: session.user.id } });
    
    if (!currentStaff) {
      currentStaff = await prisma.platformStaff.create({
        data: {
          id: session.user.id,
          email: session.user.email,
          name: session.user.name || session.user.email,
          passwordHash: "",
          roleId: "super_admin",
        },
      });
    }
    
    // Check if email exists
    const existing = await prisma.platformStaff.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: `Staff with email ${email} already exists` }, { status: 409 });
    }
    
    // Check role exists
    const role = await prisma.platformRole.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json({ error: `Role ${roleId} not found` }, { status: 404 });
    }
    
    // Create staff
    const newStaff = await prisma.platformStaff.create({
      data: {
        email,
        name: name || email,
        roleId,
        status: "active",
        passwordHash: "",
      },
      include: {
        role: { include: { permissions: true } },
      },
    });
    
    // Log audit
    await prisma.platformAuditLog.create({
      data: {
        actorType: "staff",
        actorId: currentStaff.id,
        actorName: currentStaff.name || currentStaff.email,
        action: "staff_created",
        entityType: "PlatformStaff",
        entityId: newStaff.id,
        metadata: { email, name, roleId },
      },
    });
    
    return NextResponse.json({
      staff: {
        id: newStaff.id,
        email: newStaff.email,
        name: newStaff.name,
        role: newStaff.role?.name || "none",
        roleId: newStaff.roleId,
        status: newStaff.status,
        createdAt: newStaff.createdAt.toISOString(),
        permissions: newStaff.role?.permissions.map(p => p.permission) || [],
      },
    });
  } catch (error: any) {
    console.error("POST /api/platform/staff error:", error);
    return NextResponse.json({ error: error.message || "Internal error" }, { status: error.status || 500 });
  }
}