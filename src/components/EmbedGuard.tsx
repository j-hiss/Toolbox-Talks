"use client";

// Shown inside another site? Only the ones listed in NEXT_PUBLIC_EMBED_ORIGINS (rules: src/core/embed.ts). Anywhere
// else, the app shows a short note and a button to open it on its own instead of itself, so no other site can wrap
// it and trick someone into tapping. Opened on its own (website, installed app, phone app): nothing changes.
import { useEffect, useSyncExternalStore } from "react";
import { embedVerdict, parseEmbedOrigins, type EmbedVerdict } from "@/core/embed";
import { BRAND } from "@/content/brand";

function parentOrigin(): string | null {
  const anc = (window.location as Location & { ancestorOrigins?: DOMStringList }).ancestorOrigins;
  if (anc && anc.length) return anc[0];
  try { return document.referrer ? new URL(document.referrer).origin : null; } catch { return null; }
}

function currentVerdict(): EmbedVerdict {
  let framed = false;
  try { framed = window.self !== window.top; } catch { framed = true; }
  return embedVerdict({ framed, parentOrigin: framed ? parentOrigin() : null, selfOrigin: window.location.origin, allowed: parseEmbedOrigins(process.env.NEXT_PUBLIC_EMBED_ORIGINS) });
}
const noChanges = () => () => {};

export function EmbedGuard({ children }: { children: React.ReactNode }) {
  // Where the app sits can't change while it's open; the static page assumes "on its own" until the browser says.
  const verdict = useSyncExternalStore(noChanges, currentVerdict, () => "top" as EmbedVerdict);
  useEffect(() => { if (verdict === "allowed") document.documentElement.dataset.embedded = "1"; }, [verdict]);
  if (verdict !== "blocked") return <>{children}</>;
  return (
    <main className="grid min-h-dvh place-items-center bg-bg p-6 text-fg">
      <div className="max-w-sm text-center">
        <p className="font-display text-xl font-bold">{BRAND.name} can&apos;t be shown inside this site.</p>
        <p className="mt-2 text-sm text-muted">Open it on its own to keep going. Your sign-in and records are there.</p>
        <a href={window.location.href} target="_blank" rel="noopener noreferrer"
          className="btn-lit mt-5 inline-flex min-h-12 items-center rounded-full bg-action px-6 font-semibold text-action-ink">Open {BRAND.name}</a>
      </div>
    </main>
  );
}
