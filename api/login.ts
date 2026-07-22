import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authenticateByName, JellyfinApiError, JellyfinUnreachableError } from "./_lib/jellyfin.js";
import { isAllowedUser, signSession } from "./_lib/auth.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const { username, password } = (req.body ?? {}) as { username?: string; password?: string };
  if (!username || !password) {
    res.status(400).json({ error: "missing_credentials" });
    return;
  }

  try {
    const result = await authenticateByName(username, password);

    if (!isAllowedUser(result.User.Name)) {
      res.status(403).json({ error: "not_allowed" });
      return;
    }

    const token = await signSession({
      sub: result.User.Id,
      username: result.User.Name,
      jellyfinToken: result.AccessToken,
    });

    res.status(200).json({ token, user: { id: result.User.Id, username: result.User.Name } });
  } catch (err) {
    if (err instanceof JellyfinUnreachableError) {
      res.status(503).json({ error: "jellyfin_unreachable" });
      return;
    }
    if (err instanceof JellyfinApiError && err.status === 401) {
      res.status(401).json({ error: "invalid_credentials" });
      return;
    }
    res.status(502).json({ error: "jellyfin_error" });
  }
}
