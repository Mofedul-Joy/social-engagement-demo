"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { X, Check, Loader2, Link2, Unlink } from "lucide-react";
import type { Connections, Platform } from "@/lib/types";
import { PLATFORMS, PLATFORM_LABEL } from "@/lib/types";
import { PlatformIcon, PLATFORM_COLOR } from "./PlatformIcon";

const HELPER: Record<Platform, string> = {
  reddit: "Authorize once to post comments from your Reddit account.",
  facebook: "Live posting runs through the secure browser agent (Graph API can't comment on others' posts).",
  instagram: "Live posting runs through the secure browser agent (Instagram API is gated).",
};

const PLACEHOLDER: Record<Platform, string> = {
  reddit: "u/yourusername",
  facebook: "Your name or page",
  instagram: "@yourhandle",
};

export function ConnectModal({
  connections,
  onConnect,
  onDisconnect,
  onClose,
}: {
  connections: Connections;
  onConnect: (p: Platform, handle: string) => void;
  onDisconnect: (p: Platform) => void;
  onClose: () => void;
}) {
  const [drafts, setDrafts] = useState<Record<Platform, string>>({ reddit: "", facebook: "", instagram: "" });
  const [busy, setBusy] = useState<Platform | null>(null);

  async function connect(p: Platform) {
    const handle = (drafts[p] || PLACEHOLDER[p]).trim();
    setBusy(p);
    await new Promise((r) => setTimeout(r, 900)); // simulate the OAuth / agent handshake
    setBusy(null);
    onConnect(p, normalize(p, handle));
  }

  function normalize(p: Platform, h: string) {
    if (p === "reddit") return h.startsWith("u/") ? h : `u/${h.replace(/^@/, "")}`;
    if (p === "instagram") return h.startsWith("@") ? h : `@${h}`;
    return h;
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-label="Close" />
      <motion.div
        initial={{ scale: 0.95, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.97, opacity: 0 }}
        className="glass relative w-full max-w-lg rounded-3xl p-6 sm:p-7"
      >
        <div className="flex items-start justify-between mb-1">
          <h2 className="text-lg font-bold">Connect your accounts</h2>
          <button onClick={onClose} className="btn text-[color:var(--muted)] hover:text-white -mt-1 -mr-1 p-1" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-[color:var(--muted)] mb-5">
          Comments are posted from the account you connect for each platform. You stay in control — nothing posts
          without your approval.
        </p>

        <div className="space-y-3">
          {PLATFORMS.map(({ id }) => {
            const color = PLATFORM_COLOR[id];
            const conn = connections[id];
            return (
              <div key={id} className="rounded-2xl border border-[color:var(--border)] p-4" style={{ background: `${color}0d` }}>
                <div className="flex items-center gap-3 mb-2">
                  <span className="w-8 h-8 rounded-lg grid place-items-center" style={{ background: `${color}22`, color }}>
                    <PlatformIcon platform={id} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{PLATFORM_LABEL[id]}</div>
                    <div className="text-[11px] text-[color:var(--faint)] leading-snug">{HELPER[id]}</div>
                  </div>
                  {conn && (
                    <span className="text-[11px] inline-flex items-center gap-1 font-medium" style={{ color: "#4ade80" }}>
                      <Check className="w-3.5 h-3.5" /> Connected
                    </span>
                  )}
                </div>

                {conn ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium flex-1 truncate" style={{ color }}>{conn.handle}</span>
                    <button
                      onClick={() => onDisconnect(id)}
                      className="btn text-xs text-[color:var(--muted)] hover:text-white inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[color:var(--border)]"
                    >
                      <Unlink className="w-3.5 h-3.5" /> Disconnect
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={drafts[id]}
                      onChange={(e) => setDrafts((d) => ({ ...d, [id]: e.target.value }))}
                      placeholder={PLACEHOLDER[id]}
                      className="flex-1 text-sm rounded-lg bg-[rgba(255,255,255,0.05)] border border-[color:var(--border)] focus:border-[color:var(--primary)] outline-none px-3 py-2 text-[color:var(--text)] placeholder:text-[color:var(--faint)]"
                    />
                    <button
                      onClick={() => connect(id)}
                      disabled={busy !== null}
                      className="btn text-xs font-semibold px-3.5 py-2 rounded-lg inline-flex items-center gap-1.5 shrink-0"
                      style={{ background: color, color: "#fff" }}
                    >
                      {busy === id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
                      Connect
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}
