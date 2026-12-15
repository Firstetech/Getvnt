import { errorResponse, json } from "@/lib/http";
import { clearUserSession } from "@/lib/auth";

export async function POST() {
  try {
    await clearUserSession();
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
