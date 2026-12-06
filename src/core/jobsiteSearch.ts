// Type-to-find a jobsite: "1438 lark", "hiss", or a job number ("2603-0048") finds the site among a company's jobsites
// (hundreds, once a CRM sends them). Pure module; the box that uses it is src/components/JobsiteSearch.tsx.
//
// Every word typed must appear in the name, address or job ID (any order, any case, accents ignored). Best matches
// first: a name or address that starts with what was typed, then a job ID match, then the rest; ties go to the
// nearest when the phone's location is known, then by name. Searches only the list it's given: no address lookup
// service, nothing leaves the phone.
import { distanceMeters, type Point } from "./geo";

export type SearchableSite = { id: string; name: string; address?: string; external_id?: string | null; latitude?: number | null; longitude?: number | null };

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Words of a search: letters/digits runs; "2603-004821" keeps its dash so a job number matches as typed. */
const words = (q: string) => fold(q).split(/[\s,]+/).map((w) => w.replace(/[^\p{L}\p{N}-]/gu, "")).filter(Boolean);

export function searchJobsites<T extends SearchableSite>(sites: T[], query: string, here?: Point | null, limit = 8): { site: T; meters: number | null }[] {
  const q = words(query);
  if (!q.length) return [];
  const scored: { site: T; meters: number | null; score: number }[] = [];
  for (const site of sites) {
    const name = fold(site.name), address = fold(site.address ?? ""), job = fold(site.external_id ?? "");
    const hay = `${name} ${address} ${job}`;
    if (!q.every((w) => hay.includes(w))) continue;
    const first = q[0];
    const score = name.startsWith(first) || address.startsWith(first) ? 0
      : job && job.startsWith(first) ? 1
      : new RegExp(`(^|[^\\p{L}\\p{N}])${first.replace(/[-]/g, "\\-")}`, "u").test(hay) ? 2 : 3;
    const meters = here && site.latitude != null && site.longitude != null ? distanceMeters(here, { latitude: site.latitude, longitude: site.longitude }) : null;
    scored.push({ site, meters, score });
  }
  scored.sort((a, b) => a.score - b.score || (a.meters ?? Infinity) - (b.meters ?? Infinity) || a.site.name.localeCompare(b.site.name));
  return scored.slice(0, limit).map(({ site, meters }) => ({ site, meters }));
}
