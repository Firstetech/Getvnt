import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requirePlatformAuth, requirePlatformRole } from "@/lib/platform-auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requirePlatformAuth(req);
    const { id } = await params;
    const action = new URL(req.url).searchParams.get("action");
    
    const session = await requirePlatformAuth(req);
    const staff = await prisma.platformStaff.findUnique({ where: { id: session.user.id } });
    
    if (!staff) {
      return NextResponse.json({ error: "Staff not found" }, { status: 404 });
    }
    
    const sessionRecord = await prisma.assistedAccessSession.findUnique({
      where: { id },
    });
    
    if (!sessionRecord) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    
    let updateData: any = {};
    let auditAction = "";
    
    if (action === "revoke") {
      updateData = { status: "revoked" };
      auditAction = "assisted_access_revoked";
    } else if (action === "expire") {
      updateData = { status: "expired" };
      auditAction = "assisted_access_expired";
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
    
    const updated = await prisma.assistedAccessSession.update({
      where: { id },
      data: updateData,
    });
    
    // Log audit
    await prisma.platformAuditLog.create({
      data: {
        actorType: "staff",
        actorId: staff.id,
        actorName: staff.name || staff.email,
        action: auditAction,
        entityType: "AssistedAccessSession",
        entityId: id,
        metadata: { sessionId: id, previousStatus: sessionRecord.status },
      },
    });
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("POST /api/platform/assisted-access/[id] error:", error);
    return NextResponse.json({ error: error.message || "Internal error" }, { status: error.status || 500 });
  }
}