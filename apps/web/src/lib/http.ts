import { NextResponse } from "next/server";

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status = 400, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function json(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function errorResponse(err: unknown, status?: number) {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message, details: err.details ?? null }, { status: err.status });
  }
  if (err instanceof Response) return err;
  console.error("[api] unhandled error:", err);
  const message = err instanceof Error ? err.message : "Internal server error";
  return NextResponse.json({ error: message }, { status: status || 500 });
}

export async function readJson<T = Record<string, unknown>>(request: Request): Promise<T> {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object") throw new ApiError("Request body must be a JSON object", 400);
    return body as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError("Invalid JSON body", 400);
  }
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") || "unknown";
}

export function getOrigin(request: Request): string {
  return request.headers.get("origin") || process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export function parsePagination(url: URL | URLSearchParams, defaults = { page: 1, pageSize: 25, max: 200 }) {
  const params = url instanceof URL ? url.searchParams : url;
  const page = Math.max(1, Number(params.get("page") || defaults.page) || defaults.page);
  const pageSize = Math.min(defaults.max, Math.max(1, Number(params.get("pageSize") || defaults.pageSize) || defaults.pageSize));
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
}
