import { NextResponse } from "next/server";
import { mockPosts } from "@/lib/mock";
import type { Platform, Post } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

const REDDIT_UA = "web:pulse-engagement-studio:v1.0 (by /u/pulse-demo)";

function timeAgo(utcSeconds: number): string {
  const s = Math.max(1, Math.floor(Date.now() / 1000 - utcSeconds));
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// ---- App-only OAuth token (cached ~55m) so real search works from any host ----
let tokenCache: { token: string; exp: number } | null = null;
async function redditAppToken(): Promise<string | null> {
  const id = process.env.REDDIT_CLIENT_ID;
  const secret = process.env.REDDIT_CLIENT_SECRET;
  if (!id || !secret) return null;
  if (tokenCache && tokenCache.exp > Date.now()) return tokenCache.token;
  try {
    const res = await fetch("https://www.reddit.com/api/v1/access_token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": REDDIT_UA,
      },
      body: "grant_type=client_credentials",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const j = await res.json();
    if (!j.access_token) return null;
    tokenCache = { token: j.access_token, exp: Date.now() + 55 * 60 * 1000 };
    return j.access_token;
  } catch {
    return null;
  }
}

/**
 * Real recent Reddit posts for a topic. Uses authenticated OAuth search when
 * REDDIT_CLIENT_ID/SECRET are set (works from any host); otherwise tries the
 * public JSON (often 403 from datacenters). Returns [] on failure → mock fallback.
 */
async function fetchReddit(interest: string, limit = 5): Promise<Post[]> {
  const token = await redditAppToken();
  const base = token ? "https://oauth.reddit.com" : "https://www.reddit.com";
  const url = `${base}/search${token ? "" : ".json"}?q=${encodeURIComponent(
    interest,
  )}&sort=new&t=month&limit=${limit}&type=link`;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 7000);
    const res = await fetch(url, {
      headers: {
        "User-Agent": REDDIT_UA,
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: ctl.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = await res.json();
    const children = json?.data?.children ?? [];
    return children
      .map((c: { data: Record<string, unknown> }) => c.data)
      .filter((d: Record<string, unknown>) => d && !d.over_18)
      .slice(0, limit)
      .map((d: Record<string, unknown>): Post => ({
        id: `reddit-${d.id}`,
        platform: "reddit",
        author: String(d.author ?? "redditor"),
        handle: `u/${d.author ?? "redditor"}`,
        source: `r/${d.subreddit ?? "all"}`,
        title: String(d.title ?? ""),
        body:
          String(d.selftext ?? "").slice(0, 320) ||
          `Discussion in r/${d.subreddit} — ${d.num_comments ?? 0} comments so far.`,
        url: `https://www.reddit.com${d.permalink ?? ""}`,
        createdLabel: timeAgo(Number(d.created_utc ?? Date.now() / 1000)),
        score: Number(d.ups ?? d.score ?? 0),
        comments: Number(d.num_comments ?? 0),
        live: true,
      }));
  } catch {
    return [];
  }
}

export async function POST(req: Request) {
  const { interests, platforms } = (await req.json()) as {
    interests: string[];
    platforms: Platform[];
  };
  const terms = (interests ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 4);
  const plats = (platforms ?? []).filter(Boolean);
  if (terms.length === 0 || plats.length === 0) {
    return NextResponse.json({ posts: [], liveReddit: false });
  }

  const buckets: Post[][] = [];
  let liveReddit = false;

  for (const platform of plats) {
    if (platform === "reddit") {
      for (const term of terms) {
        const live = await fetchReddit(term, 4);
        if (live.length) {
          liveReddit = true;
          buckets.push(live);
        } else {
          buckets.push(mockPosts(term, "reddit", 3)); // fallback keeps the demo flowing
        }
      }
    } else {
      for (const term of terms) buckets.push(mockPosts(term, platform, 3));
    }
  }

  // Round-robin interleave so platforms/topics are visually mixed in the grid.
  const posts: Post[] = [];
  let added = true;
  for (let i = 0; added; i++) {
    added = false;
    for (const b of buckets) {
      if (b[i]) {
        posts.push(b[i]);
        added = true;
      }
    }
  }

  return NextResponse.json({ posts: posts.slice(0, 24), liveReddit });
}
