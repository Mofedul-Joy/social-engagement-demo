"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowUp, MessageCircle, Check, Loader2, Send, Pencil } from "lucide-react";
import type { Platform, Post } from "@/lib/types";
import { PlatformIcon, PLATFORM_COLOR } from "./PlatformIcon";

const PLATFORM_LABEL: Record<Platform, string> = {
  reddit: "Reddit",
  facebook: "Facebook",
  instagram: "Instagram",
};

function fmt(n: number) {
  return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n);
}

export function PostCard({
  post,
  index,
  onToast,
}: {
  post: Post;
  index: number;
  onToast: (msg: string) => void;
}) {
  const color = PLATFORM_COLOR[post.platform];
  const [comment, setComment] = useState<string>("");
  const [generating, setGenerating] = useState(false);
  const [aiTag, setAiTag] = useState<string | null>(null);
  const [posting, setPosting] = useState<Platform | "all" | null>(null);
  const [posted, setPosted] = useState<Record<Platform, boolean>>({
    reddit: false,
    facebook: false,
    instagram: false,
  });

  async function generate() {
    setGenerating(true);
    try {
      const res = await fetch("/api/comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ post }),
      });
      const data = await res.json();
      setComment(data.comment ?? "");
      setAiTag(data.source === "ai" ? "AI" : "Draft");
    } catch {
      onToast("Couldn't generate a comment — try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function postTo(target: Platform | "all") {
    if (!comment.trim()) return;
    setPosting(target);
    await new Promise((r) => setTimeout(r, 750)); // demo: simulate publish
    const targets: Platform[] = target === "all" ? ["reddit", "facebook", "instagram"] : [target];
    setPosted((p) => {
      const next = { ...p };
      targets.forEach((t) => (next[t] = true));
      return next;
    });
    setPosting(null);
    onToast(
      target === "all"
        ? "Comment published to Reddit, Facebook & Instagram"
        : `Comment posted to ${PLATFORM_LABEL[target]}`,
    );
  }

  const allPosted = posted.reddit && posted.facebook && posted.instagram;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.4), ease: [0.2, 0.7, 0.2, 1] }}
      className="glass card-hover rounded-2xl p-5 flex flex-col relative overflow-hidden"
    >
      <div className="absolute top-0 left-0 h-[3px] w-full" style={{ background: color, opacity: 0.9 }} />

      {/* header */}
      <div className="flex items-center gap-3 mb-3">
        <div
          className="w-9 h-9 rounded-xl grid place-items-center shrink-0"
          style={{ background: `${color}1f`, color }}
        >
          <PlatformIcon platform={post.platform} className="w-[18px] h-[18px]" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold truncate">{post.author}</span>
            <span
              className="text-[10px] font-medium px-1.5 py-0.5 rounded-md shrink-0"
              style={
                post.live
                  ? { background: "rgba(34,197,94,0.14)", color: "#4ade80" }
                  : { background: "rgba(255,255,255,0.07)", color: "var(--faint)" }
              }
            >
              {post.live ? "LIVE" : "DEMO"}
            </span>
          </div>
          <div className="text-xs text-[color:var(--muted)] truncate">
            {post.source} · {post.createdLabel}
          </div>
        </div>
      </div>

      {/* body */}
      <div className="flex-1">
        {post.title && (
          <h3 className="text-[15px] font-semibold leading-snug mb-1.5 text-[color:var(--text)]">
            {post.title}
          </h3>
        )}
        <p className="text-sm text-[color:var(--muted)] leading-relaxed line-clamp-4">{post.body}</p>
      </div>

      {/* stats */}
      <div className="flex items-center gap-4 mt-3 text-xs text-[color:var(--faint)] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <ArrowUp className="w-3.5 h-3.5" /> {fmt(post.score)}
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageCircle className="w-3.5 h-3.5" /> {fmt(post.comments)}
        </span>
        {post.url !== "#" && (
          <a href={post.url} target="_blank" rel="noreferrer" className="ml-auto hover:text-[color:var(--text)] transition-colors">
            View original ↗
          </a>
        )}
      </div>

      {/* comment area */}
      <AnimatePresence initial={false}>
        {comment ? (
          <motion.div
            key="comment"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4"
          >
            <div className="flex items-center gap-1.5 mb-1.5 text-[11px] font-medium text-[color:var(--primary-2)]">
              <Sparkles className="w-3.5 h-3.5" />
              {aiTag === "AI" ? "AI-generated comment" : "Suggested comment"}
              <span className="ml-auto inline-flex items-center gap-1 text-[color:var(--faint)]">
                <Pencil className="w-3 h-3" /> editable
              </span>
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              className="w-full text-sm rounded-xl bg-[rgba(255,255,255,0.05)] border border-[color:var(--border)] focus:border-[color:var(--primary)] outline-none px-3 py-2.5 resize-none text-[color:var(--text)] leading-relaxed"
            />
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {(["reddit", "facebook", "instagram"] as Platform[]).map((p) => (
                <button
                  key={p}
                  onClick={() => postTo(p)}
                  disabled={posting !== null || posted[p]}
                  className="btn text-xs font-medium px-3 py-2 rounded-lg border inline-flex items-center gap-1.5"
                  style={{
                    borderColor: posted[p] ? "rgba(34,197,94,0.5)" : `${PLATFORM_COLOR[p]}55`,
                    background: posted[p] ? "rgba(34,197,94,0.12)" : `${PLATFORM_COLOR[p]}14`,
                    color: posted[p] ? "#4ade80" : PLATFORM_COLOR[p],
                  }}
                >
                  {posting === p ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : posted[p] ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <PlatformIcon platform={p} className="w-3.5 h-3.5" />
                  )}
                  {posted[p] ? "Posted" : PLATFORM_LABEL[p]}
                </button>
              ))}
              <button
                onClick={() => postTo("all")}
                disabled={posting !== null || allPosted}
                className="btn btn-primary text-xs font-semibold px-3.5 py-2 rounded-lg inline-flex items-center gap-1.5 ml-auto"
              >
                {posting === "all" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : allPosted ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                {allPosted ? "Posted everywhere" : "Post to All"}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="gen"
            onClick={generate}
            disabled={generating}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="btn mt-4 w-full py-2.5 rounded-xl border border-[color:var(--border-strong)] bg-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.08)] text-sm font-medium inline-flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Drafting comment…
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[color:var(--primary-2)]" /> Generate Comment
              </>
            )}
          </motion.button>
        )}
      </AnimatePresence>
    </motion.article>
  );
}
