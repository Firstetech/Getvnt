import { runScheduledAutomations, processDueRuns, scanOverdueTasks } from "@/lib/automation/engine";
import { processDiscoveryJobs } from "@/lib/lead-discovery/jobs";
import { ApiError, errorResponse, json } from "@/lib/http";
import { safeEqualHex } from "@/lib/crypto";

/**
 * Protected scheduler endpoint. Invoke from a cron runner with the
 * `x-cron-secret` header. Work is done in small batches and never inside a
 * user-facing request.
 */
export async function POST(request: Request) {
  try {
    const expected = process.env.AUTOMATION_CRON_SECRET ?? "";
    if (!expected) throw new ApiError("Automation scheduler is not configured", 503);
    const provided = request.headers.get("x-cron-secret") ?? "";
    const ok = provided.length === expected.length ? safeEqualHex(Buffer.from(expected).toString("hex"), Buffer.from(provided).toString("hex")) : false;
    if (!ok) throw new ApiError("Invalid cron secret", 401);

    const scheduled = await runScheduledAutomations();
    const overdue = await scanOverdueTasks();
    const due = await processDueRuns(50);
    const discovery = await processDiscoveryJobs(undefined, 50);
    return json({
      ok: true,
      scheduled: scheduled.triggered,
      overdueTasks: overdue,
      ...due,
      discovery,
      at: new Date().toISOString()
    });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function GET(request: Request) {
  return POST(request);
}

export const dynamic = "force-dynamic";
