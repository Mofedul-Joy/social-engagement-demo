import { NextResponse } from "next/server";
import { mockPosts } from "@/lib/mock";
import type { Platform, Post } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

const REDDIT_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function timeAgo(utcSeconds: number): string {
  const s = Math.max(1, Math.floor(Date.now() / 1000 - utcSeconds));
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** Try Reddit's free public JSON. Returns [] on any failure (caller falls back to mock). */
async function fetchReddit(interest: string, limit = 5): Promise<Post[]> {
  const url = `https://www.reddit.com/search.json?q=${encodeURIComponent(
    interest,
  )}&sort=new&t=month&limit=${limit}&type=link`;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 6000);
    const res = await fetch(url, {
      headers: { "User-Agent": REDDIT_UA, Accept: "application/json" },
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
