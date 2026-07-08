import { NextResponse } from "next/server";
import { draftComment } from "@/lib/mock";
import type { Post } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Drafts an engagement comment for a post. Uses the Anthropic API when
 * ANTHROPIC_API_KEY is set; otherwise falls back to a contextual local
 * generator so the demo always works with no keys.
 */
export async function POST(req: Request) {
  const { post } = (await req.json()) as { post: Post };
  if (!post) return NextResponse.json({ error: "missing post" }, { status: 400 });

  const key = process.env.ANTHROPIC_API_KEY;
  if (key) {
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.CLAUDE_MODEL || "claude-sonnet-5",
          max_tokens: 180,
          system:
            "You write short, natural, helpful social-media comments as a knowledgeable peer. No hype, no links, no emojis unless the platform is Instagram. 1-2 sentences. Never sound like an ad.",
          messages: [
            {
              role: "user",
              content: `Platform: ${post.platform}\nPost: ${post.title ?? ""}\n${post.body}\n\nWrite one comment I could post.`,
            },
          ],
        }),
      });
      if (r.ok) {
        const j = await r.json();
        const text = (j.content ?? []).map((b: { text?: string }) => b.text ?? "").join("").trim();
        if (text) return NextResponse.json({ comment: text, source: "ai" });
      }
    } catch {
      /* fall through to local */
    }
  }

  // Local contextual fallback — small delay so the "generating" state is visible.
  await new Promise((r) => setTimeout(r, 550));
  return NextResponse.json({ comment: draftComment(post), source: "local" });
}
