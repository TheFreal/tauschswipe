import { getUsers } from "./jellyfin.js";
import type { JellyfinUser } from "./types.js";

export function adminApiKey(): string {
  const key = process.env.JELLYFIN_API_KEY;
  if (!key) throw new Error("JELLYFIN_API_KEY is not configured");
  return key;
}

export async function listOtherUsers(currentUserId: string): Promise<JellyfinUser[]> {
  const users = await getUsers(adminApiKey());
  return users.filter((user) => user.Id !== currentUserId);
}
