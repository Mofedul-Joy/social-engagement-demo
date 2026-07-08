export type Platform = "reddit" | "facebook" | "instagram";

export interface Post {
  id: string;
  platform: Platform;
  author: string;
  handle: string;
  source: string; // subreddit / page / hashtag label
  title?: string;
  body: string;
  url: string;
  createdLabel: string; // "3h ago"
  score: number; // upvotes / likes
  comments: number;
  live: boolean; // true = fetched from a real source, false = demo data
}

export const PLATFORMS: { id: Platform; label: string; blurb: string }[] = [
  { id: "reddit", label: "Reddit", blurb: "Live via Reddit's public API" },
  { id: "facebook", label: "Facebook", blurb: "Demo feed (Graph API gated)" },
  { id: "instagram", label: "Instagram", blurb: "Demo feed (API gated)" },
];
