import { requireOwner } from "@/lib/auth";
import { errorResponse, json } from "@/lib/http";
import { capabilitiesFor } from "@/lib/owner-rbac";

export async function GET() {
  try {
    const owner = await requireOwner();
    return json({ owner, capabilities: capabilitiesFor(owner.role) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const dynamic = "force-dynamic";
