import { describe, expect, it } from "vitest";
import { createDeviceStore, isPrecious, type StoreFiles } from "./deviceStore";

// A local storage that can be filled up or wiped, like the one inside an app's browser view.
function fakeLocal(limit = Infinity) {
  const m = new Map<string, string>();
  const size = () => [...m.values()].reduce((n, v) => n + v.length, 0);
  return {
    m,
    api: {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => {
        const before = m.get(k)?.length ?? 0;
        if (size() - before + v.length > limit) throw new Error("QuotaExceededError");
        m.set(k, v);
      },
      removeItem: (k: string) => void m.delete(k),
      key: (n: number) => [...m.keys()][n] ?? null,
      get length() { return m.size; },
    },
  };
}
function fakeFiles(failWrites = false) {
  const m = new Map<string, string>();
  let writes = 0;
  const files: StoreFiles = {
    list: async () => [...m.keys()],
    read: async (n) => m.get(n) ?? null,
    write: async (n, d) => { writes++; if (failWrites) throw new Error("disk full"); m.set(n, d); },
    remove: async (n) => void m.delete(n),
  };
  return { m, files, writes: () => writes };
}

describe("device store: what counts as worth a file", () => {
  it("work not yet uploaded: talks, the talk in progress, cards, hazard reports, inspections", () => {
    for (const k of ["tt-outbox", "tt-draft-abc", "tt-card-outbox", "tt-hazard-outbox", "tt-inspections"]) expect(isPrecious(k), k).toBe(true);
    for (const k of ["tt-theme", "tt-reminders", "tt-plan-x"]) expect(isPrecious(k), k).toBe(false);
  });
});

describe("device store on the website (no files)", () => {
  it("is plain local storage, and still throws when the browser is full", () => {
    const l = fakeLocal(10);
    const s = createDeviceStore({ local: () => l.api, files: null });
    s.setItem("tt-outbox", "[1]");
    expect(s.getItem("tt-outbox")).toBe("[1]");
    expect(() => s.setItem("tt-outbox", "[1,2,3,4,5,6,7,8,9]")).toThrow();
    s.removeItem("tt-outbox");
    expect(s.getItem("tt-outbox")).toBeNull();
  });
});

describe("device store in the phone app (files)", () => {
  it("saves to both; the file brings it back when the phone clears the browser storage", async () => {
    const l = fakeLocal(); const f = fakeFiles();
    const s = createDeviceStore({ local: () => l.api, files: f.files });
    await s.ready();
    s.setItem("tt-outbox", '["talk with signatures"]');
    await s.settle();
    expect(f.m.get("tt-outbox.json")).toBe('["talk with signatures"]');
    l.m.clear(); // the phone ran low on space
    const after = createDeviceStore({ local: () => l.api, files: f.files });
    await after.ready();
    expect(after.getItem("tt-outbox")).toBe('["talk with signatures"]');
    expect(l.m.get("tt-outbox")).toBe('["talk with signatures"]'); // copied back for the next open too
  });

  it("past the browser's ~5 MB: never throws, keeps it in the file, and never lets an older copy come back", async () => {
    const l = fakeLocal(20); const f = fakeFiles();
    const s = createDeviceStore({ local: () => l.api, files: f.files });
    await s.ready();
    s.setItem("tt-draft-c1", '{"n":1}');
    const big = JSON.stringify({ n: 2, photo: "x".repeat(100) });
    expect(() => s.setItem("tt-draft-c1", big)).not.toThrow();
    expect(s.getItem("tt-draft-c1")).toBe(big);
    expect(l.m.has("tt-draft-c1")).toBe(false); // the old small copy is gone, not left to win later
    await s.settle();
    const after = createDeviceStore({ local: () => l.api, files: f.files });
    await after.ready();
    expect(after.getItem("tt-draft-c1")).toBe(big);
  });

  it("local storage wins when it has the key (it's saved first, so it's never older)", async () => {
    const l = fakeLocal(); const f = fakeFiles();
    f.m.set("tt-outbox.json", '["old"]');
    l.m.set("tt-outbox", '["new"]');
    const s = createDeviceStore({ local: () => l.api, files: f.files });
    await s.ready();
    expect(s.getItem("tt-outbox")).toBe('["new"]');
  });

  it("talks saved before this version get their file on first open", async () => {
    const l = fakeLocal(); const f = fakeFiles();
    l.m.set("tt-inspections", '["waiting"]');
    l.m.set("tt-theme", "dark");
    const s = createDeviceStore({ local: () => l.api, files: f.files });
    await s.ready(); await s.settle();
    expect(f.m.get("tt-inspections.json")).toBe('["waiting"]');
    expect(f.m.has("tt-theme.json")).toBe(false);
  });

  it("a removed draft stays removed, file included", async () => {
    const l = fakeLocal(); const f = fakeFiles();
    const s = createDeviceStore({ local: () => l.api, files: f.files });
    await s.ready();
    s.setItem("tt-draft-c1", "{}"); await s.settle();
    s.removeItem("tt-draft-c1"); await s.settle();
    expect(s.getItem("tt-draft-c1")).toBeNull();
    expect(f.m.has("tt-draft-c1.json")).toBe(false);
  });

  it("a burst of saves (a tap per signature) writes the latest, not every one", async () => {
    const l = fakeLocal(); const f = fakeFiles();
    const s = createDeviceStore({ local: () => l.api, files: f.files });
    await s.ready();
    for (let n = 1; n <= 20; n++) s.setItem("tt-draft-c1", `{"n":${n}}`);
    await s.settle();
    expect(f.m.get("tt-draft-c1.json")).toBe('{"n":20}');
    expect(f.writes()).toBeLessThanOrEqual(2);
  });

  it("says so when neither the browser storage nor the file could keep it", async () => {
    const l = fakeLocal(5); const f = fakeFiles(true);
    const errors: string[] = [];
    const s = createDeviceStore({ local: () => l.api, files: f.files, onError: (m) => errors.push(m) });
    await s.ready();
    s.setItem("tt-outbox", '["too big for both"]');
    await s.settle();
    expect(errors).toHaveLength(1);
    // A file that fails while local storage holds it is fine: nothing to tell.
    const roomy = fakeLocal();
    const s2 = createDeviceStore({ local: () => roomy.api, files: fakeFiles(true).files, onError: (m) => errors.push(m) });
    await s2.ready(); s2.setItem("tt-outbox", "[]"); await s2.settle();
    expect(errors).toHaveLength(1);
  });

  it("a save made while the files are still loading wins over the file; screens hear when loading is done", async () => {
    const l = fakeLocal(5); const f = fakeFiles();
    f.m.set("tt-draft-c1.json", '{"old":1}');
    const s = createDeviceStore({ local: () => l.api, files: f.files });
    let heard = 0;
    s.onLoaded(() => heard++);
    s.setItem("tt-draft-c1", '{"new":2}'); // too big for local storage here, so only memory and the file have it
    await s.ready();
    expect(s.getItem("tt-draft-c1")).toBe('{"new":2}');
    expect(heard).toBe(1);
    await s.settle();
    expect(f.m.get("tt-draft-c1.json")).toBe('{"new":2}');
  });

  it("other keys aren't mirrored", async () => {
    const l = fakeLocal(); const f = fakeFiles();
    const s = createDeviceStore({ local: () => l.api, files: f.files });
    await s.ready();
    s.setItem("tt-theme", "dark"); await s.settle();
    expect(f.m.size).toBe(0);
    expect(s.getItem("tt-theme")).toBe("dark");
  });
});
