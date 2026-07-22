import type { VercelRequest, VercelResponse } from "@vercel/node";
import { fetchImage, JellyfinApiError, JellyfinUnreachableError } from "../_lib/jellyfin.js";
import { AuthError, requireSession } from "../_lib/auth.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).end();
    return;
  }

  const itemId = req.query.itemId;
  if (typeof itemId !== "string") {
    res.status(400).end();
    return;
  }

  try {
    const session = await requireSession(req);
    const upstream = await fetchImage(itemId, session.jellyfinToken);
    const buffer = Buffer.from(await upstream.arrayBuffer());

    res.setHeader("Content-Type", upstream.headers.get("content-type") ?? "image/jpeg");
    res.setHeader("Cache-Control", "private, max-age=86400");
    res.status(200).send(buffer);
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(401).end();
      return;
    }
    if (err instanceof JellyfinUnreachableError) {
      res.status(503).end();
      return;
    }
    if (err instanceof JellyfinApiError) {
      res.status(err.status === 404 ? 404 : 502).end();
      return;
    }
    res.status(500).end();
  }
}
