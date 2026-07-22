import type { AuthUser, MatchItem, OtherUser, SwipeItem } from "./types";

const TOKEN_KEY = "tauschswipe_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(path, { ...options, headers });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(res.status, body.error ?? "request_failed");
  }

  return res.json() as Promise<T>;
}

export async function fetchImageBlobUrl(itemId: string, signal?: AbortSignal): Promise<string> {
  const token = getToken();
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`/api/image/${itemId}`, { headers, signal });
  if (!res.ok) throw new ApiError(res.status, "image_request_failed");

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: AuthUser }>("/api/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),
  items: (mode: "full" | "inprogress") => request<{ items: SwipeItem[]; done: boolean }>(`/api/items?mode=${mode}`),
  swipe: (itemId: string, direction: "like" | "pass") =>
    request<{ ok: true; isMatch: boolean; matchedWith: string[] }>("/api/swipe", {
      method: "POST",
      body: JSON.stringify({ itemId, direction }),
    }),
  reset: () => request<{ ok: true; clearedCount: number }>("/api/reset", { method: "POST" }),
  users: () => request<{ users: OtherUser[] }>("/api/users"),
  matches: (withUserId: string) =>
    request<{ matches: MatchItem[] }>(`/api/matches?withUserId=${encodeURIComponent(withUserId)}`),
};
