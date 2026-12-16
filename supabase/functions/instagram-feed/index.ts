import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GraphMediaItem {
  id?: string;
  caption?: string;
  media_type?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM" | string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
}

interface GraphMediaResponse {
  data?: GraphMediaItem[];
  error?: { message?: string; code?: number; type?: string };
}

export interface InstagramPost {
  id: string;
  caption: string;
  title: string;
  mediaType: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  imageUrl: string;
  permalink: string;
  timestamp: string;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
let memoryCache: { expiresAt: number; posts: InstagramPost[] } | null = null;

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

/** Extracts a calm, short display label from an Instagram caption (strips hashtags/emojis noise). */
function captionToTitle(caption: string | undefined, index: number): string {
  if (!caption) return `Moment ${String(index + 1).padStart(2, "0")}`;
  const firstLine = caption
    .split(/\r?\n/)
    .map((line) => line.replace(/#\S+/g, "").replace(/@\S+/g, "").trim())
    .find((line) => line.length >= 3);

  if (!firstLine) return `Moment ${String(index + 1).padStart(2, "0")}`;

  const cleaned = firstLine.replace(/\s+/g, " ").replace(/[.,:;–—-]+$/, "").trim();
  if (cleaned.length <= 30) return cleaned;
  const truncated = cleaned.slice(0, 30);
  const lastSpace = truncated.lastIndexOf(" ");
  return (lastSpace > 14 ? truncated.slice(0, lastSpace) : truncated).trim();
}

async function fetchFromHost(
  host: "graph.facebook.com" | "graph.instagram.com",
  accountId: string,
  accessToken: string,
  limit: number,
): Promise<{ ok: true; items: GraphMediaItem[] } | { ok: false; status: number; message: string }> {
  const fields = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp";
  const pathId = encodeURIComponent(accountId);
  const url =
    `https://${host}/v21.0/${pathId}/media` +
    `?fields=${fields}&limit=${limit}&access_token=${encodeURIComponent(accessToken)}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    const payload = (await res.json().catch(() => ({}))) as GraphMediaResponse;
    if (res.ok && Array.isArray(payload.data)) {
      return { ok: true, items: payload.data };
    }
    return {
      ok: false,
      status: res.status,
      message: payload.error?.message || `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      message: err instanceof Error ? err.message : "Network error",
    };
  }
}

function normalizePosts(items: GraphMediaItem[], maxItems: number): InstagramPost[] {
  const posts: InstagramPost[] = [];
  for (const item of items) {
    if (!item.id || !item.permalink) continue;
    const rawType = item.media_type === "VIDEO" || item.media_type === "CAROUSEL_ALBUM"
      ? item.media_type
      : "IMAGE";
    // Videos/Reels need thumbnail_url for <img> rendering; images/carousels use media_url.
    const imageUrl = rawType === "VIDEO"
      ? (item.thumbnail_url || item.media_url || "")
      : (item.media_url || item.thumbnail_url || "");
    if (!imageUrl) continue;

    const caption = (item.caption ?? "").trim();
    posts.push({
      id: item.id,
      caption,
      title: captionToTitle(caption, posts.length),
      mediaType: rawType,
      imageUrl,
      permalink: item.permalink,
      timestamp: item.timestamp ?? "",
    });
    if (posts.length >= maxItems) break;
  }
  return posts;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== "GET") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const url = new URL(req.url);
  const requestedLimit = Number(url.searchParams.get("limit") ?? "9");
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(18, Math.max(1, Math.trunc(requestedLimit)))
    : 9;

  if (memoryCache && memoryCache.expiresAt > Date.now() && memoryCache.posts.length > 0) {
    return jsonResponse(
      { ok: true, posts: memoryCache.posts.slice(0, limit), cached: true },
      200,
      { "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=3600" },
    );
  }

  const accessToken = Deno.env.get("INSTAGRAM_ACCESS_TOKEN")?.trim();
  const accountId = Deno.env.get("INSTAGRAM_ACCOUNT_ID")?.trim();

  if (!accessToken || !accountId) {
    return jsonResponse(
      { ok: false, error: "Instagram secrets are not configured.", posts: [] },
      503,
    );
  }

  // Fetch extra items so we still have `limit` renderable posts if any entry lacks an image.
  const fetchCount = Math.min(25, limit + 6);
  const isInstagramToken = /^IG/i.test(accessToken);
  const hosts: readonly ("graph.facebook.com" | "graph.instagram.com")[] = isInstagramToken
    ? ["graph.instagram.com", "graph.facebook.com"]
    : ["graph.facebook.com", "graph.instagram.com"];

  let lastError = "Unable to reach Instagram API";
  for (const host of hosts) {
    const result = await fetchFromHost(host, accountId, accessToken, fetchCount);
    if (result.ok) {
      const posts = normalizePosts(result.items, 18);
      if (posts.length > 0) {
        memoryCache = { expiresAt: Date.now() + CACHE_TTL_MS, posts };
      }
      return jsonResponse(
        { ok: true, posts: posts.slice(0, limit), cached: false },
        200,
        { "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=3600" },
      );
    }
    lastError = `${host}: ${result.message}`;
  }

  return jsonResponse(
    { ok: false, error: lastError, posts: [] },
    502,
    { "Cache-Control": "no-store" },
  );
});
