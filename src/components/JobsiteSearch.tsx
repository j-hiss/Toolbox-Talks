"use client";

// One box for picking a jobsite anywhere in the app (Home, the talk, hazard reports, the safety log): type part of
// the name, address or job number and pick from the matches, or tap "Find nearest" where the caller offers it.
// Replaces long dropdowns that stopped working once a CRM sent hundreds of jobs. Matching and order:
// src/core/jobsiteSearch.ts. Searches only this company's own list; no address service, nothing leaves the phone.
//
// Accessible as a combobox: arrow keys move through the matches, Enter picks, Escape closes.
import { useId, useMemo, useRef, useState } from "react";
import type { Point } from "@/core/geo";
import { formatDistance } from "@/core/geo";
import { searchJobsites, type SearchableSite } from "@/core/jobsiteSearch";
import { inputClass } from "./ui";

export type PickableSite = SearchableSite & { kind?: "site" | "office"; active?: boolean };

/** Shown when the box is opened before anything is typed: the caller's suggestions (e.g. nearest first). */
export type Suggestion<T> = { site: T; meters: number | null };

export function JobsiteSearch<T extends PickableSite>({
  id, sites, value, onChange, here = null, emptyLabel = null, placeholder = "Type a name, address or job number",
  suggestions, open: openProp, onOpenChange, disabled = false,
}: {
  id?: string;
  sites: T[];
  value: string;
  onChange: (id: string) => void;
  here?: Point | null;
  /** A "no jobsite" choice ("Company-wide", "Not at a jobsite"), offered at the top when set. */
  emptyLabel?: string | null;
  placeholder?: string;
  suggestions?: Suggestion<T>[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}) {
  const autoId = useId();
  const inputId = id ?? `js-${autoId}`;
  const listId = `${inputId}-list`;
  const [query, setQuery] = useState<string | null>(null); // null = not editing: the box shows the chosen site
  const [openState, setOpenState] = useState(false);
  const open = openProp ?? openState;
  const setOpen = (o: boolean) => { setOpenState(o); onOpenChange?.(o); };
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const chosen = sites.find((s) => s.id === value) ?? null;
  const results: Suggestion<T>[] = useMemo(() => {
    if (query && query.trim()) return searchJobsites(sites, query, here);
    if (suggestions?.length) return suggestions;
    // Nothing typed: the first few by name, so the box is useful at a glance.
    return [...sites].sort((a, b) => a.name.localeCompare(b.name)).slice(0, 8).map((site) => ({ site, meters: null }));
  }, [query, sites, here, suggestions]);
  const options: ({ kind: "empty" } | { kind: "site"; r: Suggestion<T> })[] = [
    ...(emptyLabel && !(query && query.trim()) ? [{ kind: "empty" as const }] : []),
    ...results.map((r) => ({ kind: "site" as const, r })),
  ];

  const pick = (siteId: string) => { onChange(siteId); setQuery(null); setOpen(false); input.current?.blur(); };
  const label = (s: T) => `${s.name}${s.kind === "office" ? " (office or shop)" : ""}`;

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, options.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && open && options[active]) {
      e.preventDefault();
      const o = options[active];
      pick(o.kind === "empty" ? "" : o.r.site.id);
    } else if (e.key === "Escape") { setQuery(null); setOpen(false); }
  };

  const shown = query ?? (chosen ? label(chosen) : "");
  const typed = !!(query && query.trim());

  return (
    <div className="relative min-w-0 flex-1 basis-48">
      <input
        ref={input}
        id={inputId}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="search"
        className={`${inputClass} pr-10`}
        placeholder={chosen || emptyLabel === null ? placeholder : emptyLabel}
        value={shown}
        disabled={disabled}
        onFocus={(e) => { setOpen(true); setActive(0); e.currentTarget.select(); }}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
        onKeyDown={onKey}
        // Let a tap on a match land before the list closes.
        onBlur={() => setTimeout(() => { setQuery(null); setOpen(false); }, 150)}
      />
      <svg aria-hidden viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
      {open && !disabled && (
        <ul id={listId} role="listbox" aria-label="Jobsites"
          className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-80 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-card">
          {options.length === 0 && (
            <li className="px-3 py-3 text-sm text-muted">{typed ? `No jobsite matches "${query!.trim()}".` : "No jobsites yet."}</li>
          )}
          {options.map((o, i) => {
            const on = i === active;
            const selected = o.kind === "empty" ? value === "" : o.r.site.id === value;
            return (
              <li key={o.kind === "empty" ? "_empty" : o.r.site.id} id={`${listId}-${i}`} role="option" aria-selected={selected}
                className={`cursor-pointer rounded-lg px-3 py-2.5 ${on ? "bg-brand-soft" : ""}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o.kind === "empty" ? "" : o.r.site.id)}>
                {o.kind === "empty" ? <span className="font-semibold text-muted">{emptyLabel}</span> : (
                  <>
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate font-semibold">{label(o.r.site)}</span>
                      {o.r.meters != null && <span className="shrink-0 text-xs tabular-nums text-muted">{formatDistance(o.r.meters)}</span>}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {[o.r.site.address && o.r.site.address !== o.r.site.name ? o.r.site.address : null, o.r.site.external_id ? `Job ${o.r.site.external_id}` : null].filter(Boolean).join(" · ") || " "}
                    </span>
                  </>
                )}
              </li>
            );
          })}
          {!typed && sites.length > results.length && (
            <li className="px-3 py-2 text-xs text-muted">Type to search all {sites.length} jobsites.</li>
          )}
        </ul>
      )}
    </div>
  );
}
