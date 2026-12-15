import { emitEvent, processDueRuns, type EmitInput } from "./engine";

/**
 * Emits automation events and schedules processing after the HTTP response so
 * long-running actions never block the request. Falls back to a detached
 * promise when called outside a Next.js request scope (workers/tests).
 */
export async function dispatchAutomation(input: EmitInput): Promise<{ runIds: string[] }> {
  const { runIds } = await emitEvent(input);
  if (!runIds.length) return { runIds };
  try {
    const { after } = await import("next/server");
    after(async () => {
      await processDueRuns(20, input.tenantId);
    });
  } catch {
    void processDueRuns(20, input.tenantId).catch((err) => console.error("[automation] background processing failed", err));
  }
  return { runIds };
}
