import type { VercelRequest, VercelResponse } from "@vercel/node";
import { JellyfinApiError, JellyfinUnreachableError } from "./_lib/jellyfin.js";
import { AuthError, requireSession } from "./_lib/auth.js";
import { listOtherUsers } from "./_lib/users.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  try {
    const session = await requireSession(req);
    const others = await listOtherUsers(session.sub);
    res.status(200).json({ users: others.map((user) => ({ id: user.Id, username: user.Name })) });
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
