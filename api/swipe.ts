import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getItems, JellyfinApiError, JellyfinUnreachableError, setRating } from "./_lib/jellyfin.js";
import { AuthError, requireSession } from "./_lib/auth.js";
import { adminApiKey, listOtherUsers } from "./_lib/users.js";
import type { JellyfinUser } from "./_lib/types.js";

async function usersWhoAlreadyLike(itemId: string, otherUsers: JellyfinUser[]): Promise<string[]> {
  const results = await Promise.all(
    otherUsers.map(async (user) => {
      const { Items } = await getItems(adminApiKey(), { Ids: itemId, userId: user.Id });
      return Items[0]?.UserData?.Likes === true ? user.Name : null;
    }),
  );
  return results.filter((name): name is string => name !== null);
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

    let matchedWith: string[] = [];
    if (direction === "like") {
      const otherUsers = await listOtherUsers(session.sub);
      matchedWith = await usersWhoAlreadyLike(itemId, otherUsers);
    }

    res.status(200).json({ ok: true, isMatch: matchedWith.length > 0, matchedWith });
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
