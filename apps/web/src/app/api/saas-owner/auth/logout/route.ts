import { errorResponse, json } from "@/lib/http";
import { clearOwnerSession } from "@/lib/auth";

export async function POST() {
  try {
    await clearOwnerSession();
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
