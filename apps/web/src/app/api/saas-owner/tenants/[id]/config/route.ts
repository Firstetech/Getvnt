import { json, readJson, ApiError } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { isConfigCategory } from "@/lib/owner-config";
import {
  updateTenantConfig,
  getTenantConfigMasked,
} from "@/lib/tenant-config";
import { audit } from "@/lib/audit";

export const GET = withOwner<{ params: Promise<{ id: string }> }>(
  "tenants:read",
  async ({ ctx }) => {
    const { id } = await ctx.params;
    const config = await getTenantConfigMasked(id);
    return json({ tenantId: id, ...config });
  }
);

export const PATCH = withOwner<{ params: Promise<{ id: string }> }>(
  "tenants:write",
  async ({ ctx, owner, request }) => {
    const { id } = await ctx.params;
    const body = await readJson<Record<string, unknown>>(request);

    // Validate that category is valid
    const categories = Object.keys(body);
    for (const category of categories) {
      if (!isConfigCategory(category)) {
        throw new ApiError(`Unknown configuration category: ${category}`, 422);
      }
    }

    // Get flattened keys for response
    const flatUpdates: Record<string, unknown> = {};
    for (const [category, settings] of Object.entries(body)) {
      if (typeof settings === "object" && settings !== null) {
        for (const [key, value] of Object.entries(settings as Record<string, unknown>)) {
          flatUpdates[key] = value;
        }
      }
    }

    await updateTenantConfig(id, body, owner.id);

    return json({ tenantId: id, success: true });
  }
);

export const dynamic = "force-dynamic";