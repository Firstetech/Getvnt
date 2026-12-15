import { json, ApiError } from "@/lib/http";
import { withOwner } from "@/lib/owner-api";
import { isConfigCategory } from "@/lib/owner-config";
import { getConfigHistory } from "@/lib/config-engine";

export const GET = withOwner<{ params: Promise<{ category: string }> }>(
  "config:read",
  async ({ ctx }) => {
    const { category } = await ctx.params;

    if (!isConfigCategory(category)) {
      throw new ApiError("Unknown configuration category", 404);
    }

    const history = await getConfigHistory(category);
    return json({ category, history });
  }
);

export const dynamic = "force-dynamic";