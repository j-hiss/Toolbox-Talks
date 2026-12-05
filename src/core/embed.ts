// Showing the app inside another site (a company's own system, like an ops dashboard). Pure module.
// Which sites may do it is deployment config, never code: NEXT_PUBLIC_EMBED_ORIGINS, a comma-separated list of web
// addresses (https://ops.example.com). Not set = no site may show the app inside it. The app's own sign-in still
// guards every company's data; this only stops other sites from framing it (clickjacking).

/** The allowed sites, as origins. Anything that isn't a full http(s) address is ignored. */
export function parseEmbedOrigins(raw: string | null | undefined): string[] {
  return (raw ?? "").split(/[\s,]+/).map((s) => s.trim()).filter(Boolean).flatMap((s) => {
    try {
      const u = new URL(s);
      return u.protocol === "https:" || u.protocol === "http:" ? [u.origin] : [];
    } catch { return []; }
  });
}

export type EmbedVerdict = "top" | "allowed" | "blocked";

/**
 * Opened on its own ("top"), inside an allowed site, or blocked. A frame whose parent can't be told is blocked:
 * not knowing who's around the app is the case this guards against.
 */
export function embedVerdict(o: { framed: boolean; parentOrigin: string | null; selfOrigin: string; allowed: string[] }): EmbedVerdict {
  if (!o.framed) return "top";
  if (!o.parentOrigin) return "blocked";
  let parent: string;
  try { parent = new URL(o.parentOrigin).origin; } catch { return "blocked"; }
  return parent === o.selfOrigin || o.allowed.includes(parent) ? "allowed" : "blocked";
}
