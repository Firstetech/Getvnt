import { ApiError } from "./http";

type Values = Record<string, unknown>;

export function str(value: unknown, field: string, opts: { min?: number; max?: number; optional?: boolean } = {}): string {
  if (value === undefined || value === null || value === "") {
    if (opts.optional) return "";
    throw new ApiError(`${field} is required`, 422);
  }
  if (typeof value !== "string") throw new ApiError(`${field} must be a string`, 422);
  const v = value.trim();
  if (opts.min !== undefined && v.length < opts.min) throw new ApiError(`${field} must be at least ${opts.min} characters`, 422);
  if (opts.max !== undefined && v.length > opts.max) throw new ApiError(`${field} must be at most ${opts.max} characters`, 422);
  return v;
}

export function optionalStr(value: unknown, max = 2000): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") throw new ApiError("Expected a string value", 422);
  const v = value.trim();
  return v.length > max ? v.slice(0, max) : v;
}

export function email(value: unknown, field = "email"): string {
  const v = str(value, field, { max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new ApiError(`${field} is not a valid email address`, 422);
  return v;
}

export function num(value: unknown, field: string, opts: { min?: number; max?: number; optional?: boolean } = {}): number {
  if (value === undefined || value === null || value === "") {
    if (opts.optional) return 0;
    throw new ApiError(`${field} is required`, 422);
  }
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) throw new ApiError(`${field} must be a number`, 422);
  if (opts.min !== undefined && n < opts.min) throw new ApiError(`${field} must be >= ${opts.min}`, 422);
  if (opts.max !== undefined && n > opts.max) throw new ApiError(`${field} must be <= ${opts.max}`, 422);
  return n;
}

export function bool(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "1") return true;
  if (value === "false" || value === "0") return false;
  return fallback;
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string, fallback?: T): T {
  if ((value === undefined || value === null || value === "") && fallback !== undefined) return fallback;
  const v = String(value) as T;
  if (!allowed.includes(v)) throw new ApiError(`${field} must be one of: ${allowed.join(", ")}`, 422);
  return v;
}

export function stringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean).slice(0, 50);
  if (typeof value === "string") {
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean)
      .slice(0, 50);
  }
  return [];
}

export function jsonObject(value: unknown): Record<string, unknown> | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

export function dateOrNull(value: unknown, field: string): Date | null {
  if (value === undefined || value === null || value === "") return null;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) throw new ApiError(`${field} must be a valid date`, 422);
  return d;
}

export function pick<T extends Values>(source: Values, keys: readonly string[]): Partial<T> {
  const out: Values = {};
  for (const k of keys) if (source[k] !== undefined) out[k] = source[k];
  return out as Partial<T>;
}
