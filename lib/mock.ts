import type { Platform, Post } from "./types";

// Deterministic-ish pseudo-random so repeated queries look stable within a run.
function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function hash(str: string) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const FIRST = ["Jordan", "Maya", "Devin", "Priya", "Alex", "Sam", "Noah", "Lena", "Marcus", "Ivy", "Theo", "Nadia"];
const HANDLE = ["buildsfast", "growthloop", "indiehacker", "0xnova", "quietfounder", "shipdaily", "makermuse", "coldbrewceo"];
const SUBS = ["Entrepreneur", "SaaS", "startups", "smallbusiness", "marketing", "AutomateEverything", "webdev", "nocode"];

const TEMPLATES: Record<Platform, ((t: string) => { title?: string; body: string })[]> = {
  reddit: [
    (t) => ({ title: `Anyone else struggling to keep up with ${t}?`, body: `We've been trying to figure out ${t} for weeks. What's actually working for you in 2026? Tools, workflows, anything.` }),
    (t) => ({ title: `How I finally got ${t} to work for my business`, body: `Sharing what moved the needle. Happy to answer questions — spent way too long guessing before this clicked.` }),
    (t) => ({ title: `Looking for recommendations on ${t}`, body: `Small team, limited budget. Need something reliable for ${t} without a huge learning curve. Suggestions welcome.` }),
    (t) => ({ title: `Is ${t} worth it or just hype?`, body: `Seeing ${t} everywhere lately. Curious whether people are getting real results or if it's mostly noise right now.` }),
  ],
  facebook: [
    (t) => ({ body: `Just wrapped a project around ${t} for a client and the results honestly surprised me. If anyone wants the breakdown, drop a comment 👇` }),
    (t) => ({ body: `Question for the group: what's your go-to approach for ${t}? Trying to level up before Q3 and would love real experiences.` }),
    (t) => ({ body: `Hot take: most people overcomplicate ${t}. Start simple, measure, iterate. That's it.` }),
  ],
  instagram: [
    (t) => ({ body: `3 things nobody tells you about ${t} 🧵 Save this for later. Which one hit hardest?` }),
    (t) => ({ body: `Behind the scenes of our ${t} setup ✨ swipe to see the before/after. Questions in the comments!` }),
    (t) => ({ body: `${t} changed how we work this year. Not sponsored, just genuinely useful. What are you using?` }),
  ],
};

const SOURCE_LABEL: Record<Platform, (r: () => number) => string> = {
  reddit: (r) => `r/${SUBS[Math.floor(r() * SUBS.length)]}`,
  facebook: (r) => ["Founders Circle", "SaaS Growth Lab", "Small Biz Owners", "AI Builders"][Math.floor(r() * 4)],
  instagram: (r) => ["#" + ["buildinpublic", "startuplife", "aitools", "marketingtips"][Math.floor(r() * 4)]][0],
};

const AGES = ["12m ago", "34m ago", "1h ago", "2h ago", "3h ago", "5h ago", "8h ago", "11h ago", "today"];

export function mockPosts(interest: string, platform: Platform, count = 4): Post[] {
  const r = rng(hash(interest + platform) + 7);
  const tpls = TEMPLATES[platform];
  const start = hash(interest + platform) % tpls.length;
  const out: Post[] = [];
  for (let i = 0; i < count; i++) {
    // cycle templates by index so cards in a bucket never repeat
    const t = tpls[(start + i) % tpls.length](interest);
    const first = FIRST[(hash(interest) + i * 5 + Math.floor(r() * 3)) % FIRST.length];
    out.push({
      id: `${platform}-mock-${hash(interest)}-${i}`,
      platform,
      author: first,
      handle: "@" + HANDLE[Math.floor(r() * HANDLE.length)],
      source: SOURCE_LABEL[platform](r),
      title: t.title,
      body: t.body,
      url: "#",
      createdLabel: AGES[Math.floor(r() * AGES.length)],
      score: Math.floor(r() * 900) + 12,
      comments: Math.floor(r() * 180) + 2,
      live: false,
    });
  }
  return out;
}

// ---- Contextual comment generator (no API key needed; sounds human, on-topic) ----
const OPENERS = [
  "This is a really common one —",
  "Been down this exact road.",
  "Solid question.",
  "Funny timing, we just tackled this.",
  "Honestly the tradeoffs here matter a lot.",
];
const MIDDLES = [
  (t: string) => `the thing that actually moved the needle for us with ${t} was starting narrow and measuring before scaling.`,
  (t: string) => `I'd skip the shiny tools at first, nail the ${t} workflow manually once, then automate the boring parts.`,
  (t: string) => `with ${t} the 80/20 is usually consistency, not the specific tool. Pick one and give it two weeks.`,
  (t: string) => `we saw the biggest jump on ${t} once we stopped guessing and set up a simple feedback loop.`,
];
const CLOSERS = [
  "Happy to share what worked if useful.",
  "Curious what others here have tried.",
  "What's your current setup?",
  "Would approach it that way again.",
];

const STOP = new Set([
  "the", "a", "an", "to", "for", "of", "on", "with", "and", "or", "my", "your", "our", "is", "it",
  "how", "do", "i", "in", "get", "got", "work", "anyone", "else", "finally", "really", "just",
  "actually", "still", "even", "want", "wants", "need", "needs", "looking", "help", "worth", "hype",
  "recommendations", "struggling", "keep", "off", "any", "some", "that", "this", "was", "are",
]);

function topicOf(post: Post): string {
  const src = (post.title || post.body).toLowerCase().replace(/[^a-z0-9 ]/g, " ");
  const words = src.split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  const picked = words.slice(0, 3).join(" ").trim();
  return picked || "this";
}

export function draftComment(post: Post): string {
  const r = rng(hash(post.id + (post.title || post.body)));
  const topic = topicOf(post);
  const o = OPENERS[Math.floor(r() * OPENERS.length)];
  const m = MIDDLES[Math.floor(r() * MIDDLES.length)](topic);
  const c = CLOSERS[Math.floor(r() * CLOSERS.length)];
  return `${o} ${m.charAt(0).toUpperCase()}${m.slice(1)} ${c}`;
}
