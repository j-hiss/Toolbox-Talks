// Turns on the offline helper (out/sw.js, made by scripts/build-sw.mjs) for the website and the installed web app.
// Not inside the iPhone/Android apps (they carry every file already), not in `npm run dev` (it would hold on to old
// code while you work), and only where browsers allow it (https, or localhost on your Mac).
import { Capacitor } from "@capacitor/core";

/** `onNewVersion`: a newer build took over while this page was open (it's still running the old code until it reloads). */
export function startOfflineApp(onNewVersion?: () => void) {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  if (process.env.NODE_ENV !== "production" || Capacitor.isNativePlatform()) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) onNewVersion?.(); });
  navigator.serviceWorker.register("/sw.js").then((reg) => {
    // A page left open for hours (or inside another system) checks for a new build when it comes back into view.
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
  }).catch(() => { /* the app still works online without it */ });
}
