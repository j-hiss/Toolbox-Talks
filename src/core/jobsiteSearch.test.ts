import { describe, expect, it } from "vitest";
import { searchJobsites } from "./jobsiteSearch";
import { nearestJobsites } from "./geo";

const site = (id: string, name: string, address: string, external_id: string | null = null, latitude: number | null = null, longitude: number | null = null) =>
  ({ id, name, address, external_id, latitude, longitude });
const SITES = [
  site("a", "Example – 1438 N Larkwood Sq", "1438 N Larkwood Sq, Exampletown, FL 33900", "2603-004821-01", 26.55, -81.9),
  site("b", "Sample – 22 Larkspur Ln", "22 Larkspur Ln, Exampletown, FL 33900", "2603-004900-01", 26.60, -81.95),
  site("c", "Office", "100 Main St, Exampletown, FL 33900", null, 26.56, -81.91),
  site("d", "Café Job – 9 Oak Ct", "9 Oak Ct, Exampletown, FL 33900", "2511-000001-02"),
];

describe("type to find a jobsite", () => {
  it("matches every word in any order, across name, address and job ID", () => {
    expect(searchJobsites(SITES, "lark 1438").map((r) => r.site.id)).toEqual(["a"]);
    expect(searchJobsites(SITES, "larkwood exampletown").map((r) => r.site.id)).toEqual(["a"]);
    expect(searchJobsites(SITES, "lark").map((r) => r.site.id).sort()).toEqual(["a", "b"]);
  });
  it("finds a job number as typed, with or without the dashes it has", () => {
    expect(searchJobsites(SITES, "2603-0049").map((r) => r.site.id)).toEqual(["b"]);
    expect(searchJobsites(SITES, "004821").map((r) => r.site.id)).toEqual(["a"]);
  });
  it("ignores case and accents; empty or no match finds nothing", () => {
    expect(searchJobsites(SITES, "CAFE").map((r) => r.site.id)).toEqual(["d"]);
    expect(searchJobsites(SITES, "   ")).toEqual([]);
    expect(searchJobsites(SITES, "zzz")).toEqual([]);
  });
  it("puts names or addresses that start with the search first, then the nearest", () => {
    const r = searchJobsites(SITES, "ex", { latitude: 26.60, longitude: -81.95 });
    expect(r[0].site.id).toBe("a"); // name starts with "Ex"
    expect(searchJobsites(SITES, "exampletown", { latitude: 26.60, longitude: -81.95 })[0].site.id).toBe("b"); // all mid-word: nearest wins
    expect(searchJobsites(SITES, "exampletown", null, 2)).toHaveLength(2);
  });
  it("lists the nearest pinned sites with distances, nearest first", () => {
    const n = nearestJobsites(SITES, { latitude: 26.551, longitude: -81.901 }, 2);
    expect(n.map((x) => x.site.id)).toEqual(["a", "c"]);
    expect(n[0].meters).toBeLessThan(n[1].meters);
    expect(nearestJobsites(SITES, { latitude: 0, longitude: 0 }).every((x) => x.site.latitude != null)).toBe(true);
  });
});
