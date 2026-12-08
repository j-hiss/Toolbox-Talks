"use client";

// Where the phone keeps what it can't afford to lose before it uploads: talks waiting for signal (with signatures and
// photos), the talk in progress, trainer cards, hazard reports and inspections.
//
// Website and installed web app: the browser's local storage, as before (the browser is asked to keep it).
// iPhone and Android app: also a file in the app's own folder (Library, not backed up to iCloud, not shown in Files).
// The browser-view storage inside an app can be cleared by the phone when it runs low on space, and holds only about
// 5 MB; the file has neither limit. So in the app:
//   - every save goes to local storage (fast, read right away) AND to the file;
//   - if local storage is full, its old copy is removed (so it can never come back older) and the file holds it;
//   - when the app opens, the file fills in anything local storage lost. Local storage wins when it has the key: it
//     is saved first, so it is never older than the file.
// Reads stay synchronous, so the outboxes and the draft didn't change shape. Providers calls ready() at start; until
// it's done reads come from local storage (normally all there), and when it's done onLoaded tells the outboxes and
// the draft to read again, so a screen that opened first still shows what the file brought back.

export type StoreFiles = {
  list(): Promise<string[]>;
  read(name: string): Promise<string | null>;
  write(name: string, data: string): Promise<void>;
  remove(name: string): Promise<void>;
};

type LocalLike = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key"> & { readonly length: number };

/** The keys worth a file: anything that holds work not yet uploaded. */
export const isPrecious = (key: string) =>
  key === "tt-outbox" || key === "tt-card-outbox" || key === "tt-hazard-outbox" || key === "tt-inspections" || key.startsWith("tt-draft-");

const fileName = (key: string) => `${encodeURIComponent(key)}.json`;
const keyOf = (name: string) => (name.endsWith(".json") ? decodeURIComponent(name.slice(0, -5)) : null);

export function createDeviceStore(opts: {
  local: () => LocalLike | null;
  files: StoreFiles | null;
  precious?: (key: string) => boolean;
  onError?: (message: string) => void;
}) {
  const precious = opts.precious ?? isPrecious;
  const memory = new Map<string, string | null>(); // native only, after ready: null = removed
  const pending = new Map<string, string | null>();
  const running = new Map<string, Promise<void>>();
  let isReady = !opts.files;
  let readying: Promise<void> | null = null;
  const loaded = new Set<() => void>();

  const local = () => { try { return opts.local(); } catch { return null; } };
  const localGet = (k: string) => { try { return local()?.getItem(k) ?? null; } catch { return null; } };

  // One write at a time per file; a burst of saves (a tap per signature) writes only the latest.
  const persist = (key: string, value: string | null) => {
    const files = opts.files;
    if (!files) return;
    pending.set(key, value);
    if (running.has(key)) return;
    const run = (async () => {
      while (pending.has(key)) {
        const v = pending.get(key)!;
        pending.delete(key);
        try {
          if (v === null) await files.remove(fileName(key)).catch(() => {});
          else await files.write(fileName(key), v);
        } catch {
          // Only a problem when local storage didn't take it either: then it's only in memory until the app closes.
          if (v !== null && localGet(key) !== v) opts.onError?.("This phone is out of room. Connect to upload what's waiting, then free some space.");
        }
      }
    })().finally(() => running.delete(key));
    running.set(key, run);
  };

  return {
    /** Native: load the files back (once). Website: nothing to do; asks the browser to keep this site's storage. */
    ready(): Promise<void> {
      if (readying) return readying;
      readying = (async () => {
        if (!opts.files) {
          try { await navigator.storage?.persist?.(); } catch { /* the browser decides */ }
          return;
        }
        const files = opts.files;
        let names: string[] = [];
        try { names = await files.list(); } catch { names = []; }
        const onDisk = new Set<string>();
        for (const name of names) {
          const key = keyOf(name);
          if (!key || !precious(key)) continue;
          onDisk.add(key);
          if (memory.has(key)) continue; // saved since the app opened: newer than the file
          const kept = localGet(key);
          if (kept !== null) { memory.set(key, kept); continue; }
          const fromFile = await files.read(name).catch(() => null);
          if (fromFile === null) continue;
          memory.set(key, fromFile);
          try { local()?.setItem(key, fromFile); } catch { /* full: the file and memory hold it */ }
        }
        // Saved before this version (local storage only): give each its file now.
        const l = local();
        if (l) {
          for (let n = 0; n < l.length; n++) {
            const key = l.key(n);
            if (key && precious(key) && !onDisk.has(key) && !memory.has(key)) {
              const v = localGet(key);
              if (v !== null) { memory.set(key, v); persist(key, v); }
            }
          }
        }
        isReady = true;
        loaded.forEach((cb) => { try { cb(); } catch { /* a listener's problem, not the store's */ } });
      })();
      return readying;
    },
    isReady: () => isReady,
    /** Called once the files are loaded back (phone app), so anything that read early reads again. */
    onLoaded(cb: () => void) { loaded.add(cb); return () => { loaded.delete(cb); }; },
    getItem(key: string): string | null {
      if (opts.files && precious(key) && memory.has(key)) return memory.get(key) ?? null;
      return localGet(key);
    },
    /** Website: throws when the browser is out of room, as before. App: never throws; the file holds it. */
    setItem(key: string, value: string) {
      if (!opts.files || !precious(key)) { const l = local(); if (!l) throw new Error("no storage"); l.setItem(key, value); return; }
      memory.set(key, value);
      try { local()?.setItem(key, value); } catch { try { local()?.removeItem(key); } catch { /* fine */ } }
      persist(key, value);
    },
    removeItem(key: string) {
      try { local()?.removeItem(key); } catch { /* fine */ }
      if (!opts.files || !precious(key)) return;
      memory.set(key, null);
      persist(key, null);
    },
    /** Wait for every file write that has started (tests; the app pausing). */
    async settle() { while (running.size) await Promise.all([...running.values()]); },
  };
}

export type DeviceStore = ReturnType<typeof createDeviceStore>;

/** The app's folder for these files (native only). */
function nativeFiles(): StoreFiles {
  const fs = () => import("@capacitor/filesystem");
  const DIR = "device-store";
  const where = async () => { const m = await fs(); return { fs: m.Filesystem, directory: m.Directory.LibraryNoCloud, encoding: m.Encoding.UTF8 }; };
  return {
    async list() {
      const { fs: f, directory } = await where();
      let names: string[] = [];
      try { names = (await f.readdir({ path: DIR, directory })).files.map((x) => x.name); } catch { return []; }
      return [...new Set(names.map((n) => n.replace(/\.tmp$/, "")))];
    },
    async read(name) {
      const { fs: f, directory, encoding } = await where();
      const get = async (path: string) => {
        try {
          const r = await f.readFile({ path, directory, encoding });
          if (typeof r.data !== "string") return null;
          JSON.parse(r.data); // a whole file, not half of one
          return r.data;
        } catch { return null; }
      };
      return (await get(`${DIR}/${name}`)) ?? (await get(`${DIR}/${name}.tmp`));
    },
    async write(name, data) {
      const { fs: f, directory, encoding } = await where();
      // Two copies, one after the other: if the app is killed in the middle of either write, the other copy is whole
      // (read() takes the main file, or the .tmp one when the main one is cut off).
      await f.writeFile({ path: `${DIR}/${name}.tmp`, data, directory, encoding, recursive: true });
      await f.writeFile({ path: `${DIR}/${name}`, data, directory, encoding, recursive: true });
    },
    async remove(name) {
      const { fs: f, directory } = await where();
      await f.deleteFile({ path: `${DIR}/${name}`, directory }).catch(() => {});
      await f.deleteFile({ path: `${DIR}/${name}.tmp`, directory }).catch(() => {});
    },
  };
}

let shared: DeviceStore | null = null;
let errorHandler: ((message: string) => void) | null = null;
/** Shown to the person when a save couldn't be kept (Providers points this at a toast). */
export function onDeviceStoreError(cb: (message: string) => void) { errorHandler = cb; }

/** The app's one store. The native check runs on first use, in the browser. */
export function deviceStore(): DeviceStore {
  if (shared) return shared;
  let native = false;
  try {
    // Capacitor sets this global in the iPhone and Android apps; the website never has it.
    native = !!(globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  } catch { native = false; }
  shared = createDeviceStore({
    local: () => (typeof localStorage === "undefined" ? null : localStorage),
    files: native ? nativeFiles() : null,
    onError: (m) => errorHandler?.(m),
  });
  return shared;
}
