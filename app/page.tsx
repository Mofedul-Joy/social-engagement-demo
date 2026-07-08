"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Loader2, ArrowLeft, Radio, Sparkles, Plus, Link2 } from "lucide-react";
import type { Connections, Platform, Post } from "@/lib/types";
import { PLATFORMS, EMPTY_CONNECTIONS } from "@/lib/types";
import { PlatformIcon, PLATFORM_COLOR } from "@/components/PlatformIcon";
import { PostCard } from "@/components/PostCard";
import { ConnectModal } from "@/components/ConnectModal";

const STORAGE_KEY = "pulse.connections.v1";

const SUGGESTIONS = ["AI automation", "SaaS growth", "no-code tools", "cold email", "indie hacking"];

export default function Home() {
  const [interests, setInterests] = useState<string[]>(["AI automation"]);
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<Platform[]>(["reddit", "facebook", "instagram"]);
  const [view, setView] = useState<"input" | "results">("input");
  const [loading, setLoading] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [liveReddit, setLiveReddit] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [connections, setConnections] = useState<Connections>(EMPTY_CONNECTIONS);
  const [showConnect, setShowConnect] = useState(false);

  // hydrate + persist connected accounts
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setConnections({ ...EMPTY_CONNECTIONS, ...JSON.parse(raw) });
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(connections));
    } catch {}
  }, [connections]);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  }, []);

  const connect = (p: Platform, handle: string) => setConnections((c) => ({ ...c, [p]: { handle } }));
  const disconnect = (p: Platform) => setConnections((c) => ({ ...c, [p]: null }));
  const connectedCount = (Object.values(connections) as (Connections[Platform])[]).filter(Boolean).length;

  function addInterest(v: string) {
    const t = v.trim();
    if (t && !interests.includes(t)) setInterests((p) => [...p, t]);
    setDraft("");
  }
  function removeInterest(t: string) {
    setInterests((p) => p.filter((x) => x !== t));
  }
  function togglePlatform(p: Platform) {
    setSelected((s) => (s.includes(p) ? s.filter((x) => x !== p) : [...s, p]));
  }

  const canSearch = interests.length > 0 && selected.length > 0 && !loading;

  async function search() {
    if (!canSearch) return;
    setLoading(true);
    setView("results");
    setPosts([]);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interests, platforms: selected }),
      });
      const data = await res.json();
      setPosts(data.posts ?? []);
      setLiveReddit(!!data.liveReddit);
    } catch {
      flash("Something went wrong fetching posts.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 py-10">
      {/* top brand */}
      <header className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl grid place-items-center btn-primary">
            <Radio className="w-[18px] h-[18px]" strokeWidth={2.4} />
          </div>
          <div className="leading-tight">
            <div className="font-bold tracking-tight">Pulse</div>
            <div className="text-[11px] text-[color:var(--faint)] -mt-0.5">Engagement Studio</div>
          </div>
        </div>
        <button
          onClick={() => setShowConnect(true)}
          className="btn glass rounded-xl px-3.5 py-2 text-sm font-medium inline-flex items-center gap-2 hover:border-[color:var(--border-strong)]"
        >
          <Link2 className="w-4 h-4 text-[color:var(--primary-2)]" />
          {connectedCount > 0 ? (
            <span className="flex items-center gap-1.5">
              Accounts
              <span className="text-[11px] rounded-full px-1.5 py-0.5" style={{ background: "rgba(34,197,94,0.16)", color: "#4ade80" }}>
                {connectedCount} connected
              </span>
            </span>
          ) : (
            "Connect accounts"
          )}
        </button>
      </header>

      <AnimatePresence mode="wait">
        {view === "input" ? (
          <motion.section
            key="input"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
          >
            {/* hero */}
            <div className="max-w-2xl mb-10">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[color:var(--muted)] glass rounded-full px-3 py-1.5 mb-5">
                <Sparkles className="w-3.5 h-3.5 text-[color:var(--primary-2)]" />
                Find, draft, and engage — across every platform
              </div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05] mb-4">
                Turn trending posts into <span className="gradient-text">real conversations</span>.
              </h1>
              <p className="text-[color:var(--muted)] text-base sm:text-lg leading-relaxed">
                Enter what you care about and pick your platforms. Pulse pulls the most recent
                matching posts, drafts a natural comment for each, and lets you engage everywhere
                in one click.
              </p>
            </div>

            {/* input card */}
            <div className="glass rounded-3xl p-6 sm:p-8 max-w-3xl">
              {/* interests */}
              <label className="block text-sm font-semibold mb-2">Your interests &amp; topics</label>
              <p className="text-xs text-[color:var(--faint)] mb-3">
                Add a few keywords or niches. We search the most recent posts for each.
              </p>
              <div className="flex flex-wrap gap-2 mb-3">
                {interests.map((t) => (
                  <motion.span
                    layout
                    key={t}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium rounded-lg pl-3 pr-2 py-1.5"
                    style={{ background: "rgba(225,29,72,0.14)", color: "#fda4b4" }}
                  >
                    {t}
                    <button onClick={() => removeInterest(t)} className="btn hover:text-white" aria-label={`Remove ${t}`}>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </motion.span>
                ))}
              </div>
              <div className="flex gap-2 mb-4">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addInterest(draft);
                    }
                  }}
                  placeholder="e.g. AI automation, SaaS growth…"
                  className="flex-1 text-sm rounded-xl bg-[rgba(255,255,255,0.05)] border border-[color:var(--border)] focus:border-[color:var(--primary)] outline-none px-4 py-3 text-[color:var(--text)] placeholder:text-[color:var(--faint)]"
                />
                <button
                  onClick={() => addInterest(draft)}
                  disabled={!draft.trim()}
                  className="btn px-4 rounded-xl border border-[color:var(--border-strong)] bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.09)] inline-flex items-center gap-1.5 text-sm font-medium"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-7">
                <span className="text-xs text-[color:var(--faint)] py-1">Try:</span>
                {SUGGESTIONS.filter((s) => !interests.includes(s)).map((s) => (
                  <button
                    key={s}
                    onClick={() => addInterest(s)}
                    className="btn text-xs text-[color:var(--muted)] hover:text-[color:var(--text)] rounded-md px-2 py-1 border border-[color:var(--border)] hover:border-[color:var(--border-strong)]"
                  >
                    + {s}
                  </button>
                ))}
              </div>

              {/* platforms */}
              <label className="block text-sm font-semibold mb-2">Platforms</label>
              <p className="text-xs text-[color:var(--faint)] mb-3">Choose where to look and engage.</p>
              <div className="grid sm:grid-cols-3 gap-3 mb-8">
                {PLATFORMS.map((p) => {
                  const on = selected.includes(p.id);
                  const color = PLATFORM_COLOR[p.id];
                  return (
                    <button
                      key={p.id}
                      onClick={() => togglePlatform(p.id)}
                      className="btn text-left rounded-2xl p-4 border transition-all"
                      style={{
                        borderColor: on ? color : "var(--border)",
                        background: on ? `${color}14` : "rgba(255,255,255,0.02)",
                      }}
                      aria-pressed={on}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className="w-8 h-8 rounded-lg grid place-items-center"
                          style={{ background: `${color}22`, color }}
                        >
                          <PlatformIcon platform={p.id} className="w-4 h-4" />
                        </span>
                        <span
                          className="w-4 h-4 rounded-full border grid place-items-center"
                          style={{ borderColor: on ? color : "var(--border-strong)", background: on ? color : "transparent" }}
                        >
                          {on && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                      <div className="text-sm font-semibold">{p.label}</div>
                      <div className="text-[11px] text-[color:var(--faint)] mt-0.5 leading-snug">{p.blurb}</div>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={search}
                disabled={!canSearch}
                className="btn btn-primary w-full py-3.5 rounded-2xl font-semibold text-[15px] inline-flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                Find recent posts
              </button>
            </div>
          </motion.section>
        ) : (
          <motion.section
            key="results"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            {/* results header */}
            <div className="flex flex-wrap items-center gap-4 mb-6">
              <button
                onClick={() => setView("input")}
                className="btn inline-flex items-center gap-1.5 text-sm font-medium text-[color:var(--muted)] hover:text-[color:var(--text)]"
              >
                <ArrowLeft className="w-4 h-4" /> New search
              </button>
              <div className="h-4 w-px bg-[color:var(--border-strong)]" />
              <div className="flex flex-wrap items-center gap-1.5 text-sm">
                <span className="text-[color:var(--faint)]">Recent posts for</span>
                {interests.map((t, i) => (
                  <span key={t} className="font-medium text-[color:var(--text)]">
                    {t}
                    {i < interests.length - 1 ? "," : ""}
                  </span>
                ))}
              </div>
              <div className="ml-auto flex items-center gap-2">
                {selected.map((p) => (
                  <span
                    key={p}
                    className="w-7 h-7 rounded-lg grid place-items-center"
                    style={{ background: `${PLATFORM_COLOR[p]}1f`, color: PLATFORM_COLOR[p] }}
                  >
                    <PlatformIcon platform={p} className="w-3.5 h-3.5" />
                  </span>
                ))}
              </div>
            </div>

            {liveReddit && !loading && (
              <div className="text-xs text-[color:var(--muted)] mb-4 inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[color:var(--green)]" />
                Reddit results are live. Facebook &amp; Instagram use demo data (their APIs are gated).
              </div>
            )}

            {/* grid */}
            {loading ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="glass rounded-2xl p-5 h-64 skeleton" />
                ))}
              </div>
            ) : posts.length === 0 ? (
              <div className="glass rounded-2xl p-16 text-center text-[color:var(--muted)]">
                No posts found. Try broader interests.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {posts.map((post, i) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    index={i}
                    connectedHandle={connections[post.platform]?.handle ?? null}
                    onNeedConnect={() => setShowConnect(true)}
                    onToast={flash}
                  />
                ))}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* connect accounts modal */}
      <AnimatePresence>
        {showConnect && (
          <ConnectModal
            connections={connections}
            onConnect={connect}
            onDisconnect={disconnect}
            onClose={() => setShowConnect(false)}
          />
        )}
      </AnimatePresence>

      {/* toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 glass rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 shadow-2xl"
            role="status"
            aria-live="polite"
          >
            <span className="w-5 h-5 rounded-full grid place-items-center btn-primary">
              <Sparkles className="w-3 h-3" />
            </span>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
