import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getItems, JellyfinApiError, JellyfinUnreachableError, setRating } from "./_lib/jellyfin.js";
import { AuthError, requireSession } from "./_lib/auth.js";
import { adminApiKey, resolvePartnerUserId } from "./_lib/partner.js";

async function partnerAlreadyLikes(itemId: string, partnerUserId: string): Promise<boolean> {
  const { Items } = await getItems(adminApiKey(), { Ids: itemId, userId: partnerUserId });
  return Items[0]?.UserData?.Likes === true;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  try {
    const session = await requireSession(req);
    const { itemId, direction } = (req.body ?? {}) as { itemId?: string; direction?: "like" | "pass" };
    if (!itemId || (direction !== "like" && direction !== "pass")) {
      res.status(400).json({ error: "invalid_body" });
      return;
    }

    await setRating(session.jellyfinToken, itemId, direction === "like");

    let isMatch = false;
    if (direction === "like") {
      const partnerUserId = await resolvePartnerUserId(session.username);
      if (partnerUserId) {
        isMatch = await partnerAlreadyLikes(itemId, partnerUserId);
      }
    }

    res.status(200).json({ ok: true, isMatch });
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
