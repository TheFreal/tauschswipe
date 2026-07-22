import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getItems, getNextUp, getResume, JellyfinApiError, JellyfinUnreachableError } from "./_lib/jellyfin.js";
import { AuthError, requireSession } from "./_lib/auth.js";
import type { JellyfinItem, SwipeItem } from "./_lib/types.js";

const CHUNK_SIZE = 40;
const TARGET_BATCH = 20;
const MAX_ATTEMPTS = 4;

function toSwipeItem(item: JellyfinItem): SwipeItem {
  return {
    id: item.Id,
    name: item.Name,
    type: item.Type,
    overview: item.Overview ?? null,
    year: item.ProductionYear ?? null,
    rating: item.CommunityRating ?? null,
    posterUrl: `/api/image/${item.Id}`,
  };
}

const isUnswiped = (item: JellyfinItem) => item.UserData?.Likes == null;

async function collectFullCatalog(token: string): Promise<{ items: JellyfinItem[]; done: boolean }> {
  const collected = new Map<string, JellyfinItem>();
  let done = false;

  for (let attempt = 0; attempt < MAX_ATTEMPTS && collected.size < TARGET_BATCH; attempt++) {
    const { Items } = await getItems(token, {
      IncludeItemTypes: "Movie,Series",
      Recursive: true,
      SortBy: "Random",
      Limit: CHUNK_SIZE,
      Fields: "Overview,ProductionYear,CommunityRating",
    });

    if (Items.length === 0) {
      done = true;
      break;
    }

    let newFound = 0;
    for (const item of Items) {
      if (isUnswiped(item) && !collected.has(item.Id)) {
        collected.set(item.Id, item);
        newFound++;
      }
    }

    if (newFound === 0) {
      done = true;
      break;
    }
  }

  return { items: [...collected.values()].slice(0, TARGET_BATCH), done };
}

async function collectInProgress(token: string): Promise<{ items: JellyfinItem[]; done: boolean }> {
  const [resume, nextUp] = await Promise.all([getResume(token), getNextUp(token)]);

  const candidateIds = new Map<string, true>();
  for (const item of [...resume.Items, ...nextUp.Items]) {
    const candidateId = item.Type === "Episode" && item.SeriesId ? item.SeriesId : item.Id;
    candidateIds.set(candidateId, true);
  }

  if (candidateIds.size === 0) {
    return { items: [], done: true };
  }

  const { Items } = await getItems(token, {
    Ids: [...candidateIds.keys()].join(","),
    Fields: "Overview,ProductionYear,CommunityRating",
  });

  return { items: Items.filter(isUnswiped), done: true };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  try {
    const session = await requireSession(req);
    const mode = req.query.mode === "inprogress" ? "inprogress" : "full";

    const { items, done } =
      mode === "inprogress" ? await collectInProgress(session.jellyfinToken) : await collectFullCatalog(session.jellyfinToken);

    res.status(200).json({ items: items.map(toSwipeItem), done });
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
