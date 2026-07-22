import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getItems, JellyfinApiError, JellyfinUnreachableError } from "./_lib/jellyfin.js";
import { AuthError, requireSession } from "./_lib/auth.js";
import { adminApiKey, resolvePartnerUserId } from "./_lib/partner.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  try {
    const session = await requireSession(req);
    const partnerUserId = await resolvePartnerUserId(session.username);

    if (!partnerUserId) {
      res.status(200).json({ matches: [] });
      return;
    }

    const [own, partner] = await Promise.all([
      getItems(session.jellyfinToken, {
        Filters: "Likes",
        Recursive: true,
        IncludeItemTypes: "Movie,Series",
        Fields: "ProductionYear",
      }),
      getItems(adminApiKey(), {
        userId: partnerUserId,
        Filters: "Likes",
        Recursive: true,
        IncludeItemTypes: "Movie,Series",
        Fields: "ProductionYear",
      }),
    ]);

    const partnerLikedIds = new Set(partner.Items.map((item) => item.Id));
    const matches = own.Items.filter((item) => partnerLikedIds.has(item.Id)).map((item) => ({
      id: item.Id,
      name: item.Name,
      type: item.Type,
      year: item.ProductionYear ?? null,
      posterUrl: `/api/image/${item.Id}`,
    }));

    res.status(200).json({ matches });
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    if (err instanceof JellyfinUnreachableError) {
      res.status(503).json({ error: "jellyfin_unreachable" });
      return;
    }
    if (err instanceof JellyfinApiError) {
      res.status(502).json({ error: "jellyfin_error" });
      return;
    }
    res.status(500).json({ error: "internal_error" });
  }
}
