"use client";

// "Where are we?" Type to find today's jobsite (name, address or job number), or let the phone's GPS find the nearest:
// standing on one picks it; otherwise the closest few are listed, nearest first, to pick from.
// The choice is remembered on this device per company; the talk flow will read it.
import { useEffect, useState } from "react";
import Link from "next/link";
import { listJobsites } from "@/lib/data/company";
import type { Jobsite } from "@/lib/data/types";
import { getLocation, LocationError } from "@/lib/location";
import { formatDistance, nearestJobsites, type Point } from "@/core/geo";
import { resolveScannedSite } from "@/core/sitelink";
import { takeScan } from "@/lib/scan";
import { Button, GroupHeading, Notice } from "./ui";
import { JobsiteSearch, type Suggestion } from "./JobsiteSearch";

const key = (companyId: string) => `tt-jobsite-${companyId}`;
export function readChosenJobsite(companyId: string): string | null {
  try { return localStorage.getItem(key(companyId)); } catch { return null; }
}
function writeChosenJobsite(companyId: string, id: string) {
  try { localStorage.setItem(key(companyId), id); } catch { /* not remembered; fine */ }
}

export function JobsitePicker({ companyId, isAdmin, onChange }: { companyId: string; isAdmin: boolean; onChange?: (site: Jobsite | null) => void }) {
  const [sites, setSites] = useState<Jobsite[] | null>(null);
  const [chosen, setChosen] = useState<string>("");
  const [status, setStatus] = useState<{ tone: "info" | "error" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [here, setHere] = useState<Point | null>(null);
  const [nearby, setNearby] = useState<Suggestion<Jobsite>[] | undefined>(undefined);
  const [listOpen, setListOpen] = useState(false);

  useEffect(() => {
    let live = true;
    listJobsites(companyId)
      .then((s) => {
        if (!live) return;
        setSites(s);
        // Opened from a jobsite QR sticker: pick that site, but only if it's one of this company's.
        const scanned = resolveScannedSite(takeScan(), s);
        if (scanned.kind === "found") {
          writeChosenJobsite(companyId, scanned.site.id);
          setStatus({ tone: "ok", text: `Jobsite set from the QR sticker: ${scanned.site.name}.` });
        } else if (scanned.kind === "not_ours") {
          setStatus({ tone: "error", text: "That QR sticker is for a jobsite this company doesn't have (or it was removed). Pick the jobsite below." });
        }
        const saved = readChosenJobsite(companyId);
        setChosen(s.some((x) => x.id === saved) ? saved! : "");
        onChange?.(s.find((x) => x.id === saved) ?? null);
      })
      .catch((e) => live && setStatus({ tone: "error", text: e instanceof Error ? e.message : String(e) }));
    return () => { live = false; };
    // onChange is reported once per load; a new callback identity shouldn't reload the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const choose = (id: string) => { setChosen(id); writeChosenJobsite(companyId, id); onChange?.(sites?.find((x) => x.id === id) ?? null); };

  const findNearest = async () => {
    if (!sites) return;
    setBusy(true);
    setStatus({ tone: "info", text: "Finding your location…" });
    try {
      const point = await getLocation();
      setHere(point);
      const near = nearestJobsites(sites.filter((x) => x.active !== false), point, 5);
      const r = near[0];
      if (!r) setStatus({ tone: "error", text: "None of your jobsites has a GPS point yet. Type the address to find it, or pin them in Admin → Jobsites while on site." });
      else if (r.atSite) { choose(r.site.id); setNearby(undefined); setStatus({ tone: "ok", text: `You're at ${r.site.name}.` }); }
      else {
        // Not standing on one: list the closest, nearest first, to pick from (or type to search).
        setNearby(near.map((n) => ({ site: n.site, meters: n.meters })));
        setListOpen(true);
        setStatus({ tone: "info", text: `Closest is ${r.site.name}, ${formatDistance(r.meters)} away. Pick from the list, or type the address.` });
      }
    } catch (e) {
      setStatus({ tone: "error", text: e instanceof LocationError ? e.message : String(e) });
    }
    setBusy(false);
  };

  return (
    <section>
      <GroupHeading>Jobsite</GroupHeading>
      {sites && sites.length === 0 ? (
        <p className="mt-3 text-sm text-muted">
          No jobsites yet.{" "}
          {isAdmin ? <Link className="font-semibold text-brand-text underline underline-offset-2" href="/admin/#jobsites">Add one in Admin</Link> : "Ask your admin to add them."}
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <JobsiteSearch id="jobsite-pick" sites={sites ?? []} value={chosen} disabled={!sites} here={here}
            placeholder={sites ? "Type a name, address or job number" : "Loading…"}
            suggestions={nearby} open={listOpen} onOpenChange={setListOpen}
            onChange={(id) => { choose(id); setNearby(undefined); if (id) setStatus(null); }} />
          <Button size="sm" variant="ghost" onClick={findNearest} disabled={!sites || busy}>{busy ? "Locating…" : "Find nearest"}</Button>
        </div>
      )}
      {status && <div className="mt-3"><Notice tone={status.tone}>{status.text}</Notice></div>}
    </section>
  );
}
