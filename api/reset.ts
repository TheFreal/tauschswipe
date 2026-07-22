import type { VercelRequest, VercelResponse } from "@vercel/node";
import { deleteRating, getItems, JellyfinApiError, JellyfinUnreachableError } from "./_lib/jellyfin.js";
import { AuthError, requireSession } from "./_lib/auth.js";

const CONCURRENCY = 8;

async function mapWithConcurrency<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const item = items[index++];
      await fn(item);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  try {
    const session = await requireSession(req);

    const { Items } = await getItems(session.jellyfinToken, {
      Filters: "Likes,Dislikes",
      Recursive: true,
      IncludeItemTypes: "Movie,Series",
    });

    await mapWithConcurrency(Items, CONCURRENCY, (item) => deleteRating(session.jellyfinToken, item.Id));

    res.status(200).json({ ok: true, clearedCount: Items.length });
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
