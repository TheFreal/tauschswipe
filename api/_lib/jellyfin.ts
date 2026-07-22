import type { JellyfinAuthResult, JellyfinItemsResponse, JellyfinUser } from "./types.js";

const TIMEOUT_MS = 8000;
const CLIENT_INFO = 'MediaBrowser Client="tauschswipe", Device="tauschswipe-web", DeviceId="tauschswipe-web-1", Version="0.1.0"';

export class JellyfinUnreachableError extends Error {
  constructor(cause: unknown) {
    super("jellyfin_unreachable");
    this.cause = cause;
  }
}

export class JellyfinApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function baseUrl(): string {
  const url = process.env.JELLYFIN_URL;
  if (!url) throw new Error("JELLYFIN_URL is not configured");
  return url.replace(/\/+$/, "");
}

async function jellyfinFetch(
  path: string,
  options: {
    method?: string;
    token?: string;
    query?: Record<string, string | number | boolean | undefined>;
    body?: unknown;
  } = {},
): Promise<Response> {
  const { method = "GET", token, query, body } = options;
  const url = new URL(baseUrl() + path);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }

  const headers: Record<string, string> = {
    "X-Emby-Authorization": CLIENT_INFO,
  };
  if (token) headers["X-Emby-Token"] = token;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    throw new JellyfinUnreachableError(err);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new JellyfinApiError(response.status, `Jellyfin request failed: ${method} ${path} -> ${response.status}`);
  }
  return response;
}

export async function authenticateByName(username: string, password: string): Promise<JellyfinAuthResult> {
  const res = await jellyfinFetch("/Users/AuthenticateByName", {
    method: "POST",
    body: { Username: username, Pw: password },
  });
  return (await res.json()) as JellyfinAuthResult;
}

export async function getItems(
  token: string,
  params: Record<string, string | number | boolean | undefined>,
): Promise<JellyfinItemsResponse> {
  const res = await jellyfinFetch("/Items", { token, query: { enableUserData: true, ...params } });
  return (await res.json()) as JellyfinItemsResponse;
}

export async function getResume(token: string, limit = 100): Promise<JellyfinItemsResponse> {
  const res = await jellyfinFetch("/UserItems/Resume", { token, query: { limit } });
  return (await res.json()) as JellyfinItemsResponse;
}

export async function getNextUp(token: string, limit = 100): Promise<JellyfinItemsResponse> {
  const res = await jellyfinFetch("/Shows/NextUp", { token, query: { limit } });
  return (await res.json()) as JellyfinItemsResponse;
}

export async function setRating(token: string, itemId: string, likes: boolean): Promise<void> {
  await jellyfinFetch(`/UserItems/${itemId}/Rating`, { method: "POST", token, query: { likes } });
}

export async function deleteRating(token: string, itemId: string): Promise<void> {
  await jellyfinFetch(`/UserItems/${itemId}/Rating`, { method: "DELETE", token });
}

export async function getUsers(apiKey: string): Promise<JellyfinUser[]> {
  const res = await jellyfinFetch("/Users", { token: apiKey });
  return (await res.json()) as JellyfinUser[];
}

export async function fetchImage(itemId: string, token: string): Promise<Response> {
  return jellyfinFetch(`/Items/${itemId}/Images/Primary`, { token });
}
