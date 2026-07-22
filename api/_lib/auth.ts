import { SignJWT, jwtVerify } from "jose";
import type { VercelRequest } from "@vercel/node";
import type { SessionPayload } from "./types.js";

export class AuthError extends Error {}

function secret(): Uint8Array {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not configured");
  return new TextEncoder().encode(value);
}

export async function signSession(payload: { sub: string; username: string; jellyfinToken: string }): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
}

export async function verifySession(token: string): Promise<SessionPayload> {
  const { payload } = await jwtVerify(token, secret());
  return payload as SessionPayload;
}

export async function requireSession(req: VercelRequest): Promise<SessionPayload> {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) throw new AuthError("missing bearer token");
  try {
    return await verifySession(header.slice("Bearer ".length));
  } catch {
    throw new AuthError("invalid or expired token");
  }
}

export function getAllowedUsers(): string[] {
  return (process.env.JELLYFIN_ALLOWED_USERS ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function isAllowedUser(username: string): boolean {
  return getAllowedUsers().some((allowed) => allowed.toLowerCase() === username.toLowerCase());
}

export function getPartnerUsername(username: string): string | null {
  const partner = getAllowedUsers().find((allowed) => allowed.toLowerCase() !== username.toLowerCase());
  return partner ?? null;
}
