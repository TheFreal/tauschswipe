import { getUsers } from "./jellyfin.js";
import { getPartnerUsername } from "./auth.js";

export function adminApiKey(): string {
  const key = process.env.JELLYFIN_API_KEY;
  if (!key) throw new Error("JELLYFIN_API_KEY is not configured");
  return key;
}

export async function resolvePartnerUserId(username: string): Promise<string | null> {
  const partnerUsername = getPartnerUsername(username);
  if (!partnerUsername) return null;

  const users = await getUsers(adminApiKey());
  const partner = users.find((user) => user.Name.toLowerCase() === partnerUsername.toLowerCase());
  return partner?.Id ?? null;
}
