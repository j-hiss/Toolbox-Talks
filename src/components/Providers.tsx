"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SessionProvider, useSession } from "@/lib/session";
import { applyTheme, rememberedTheme } from "@/lib/theme";
import { Toaster, toast } from "./toast";
import { startOfflineApp } from "@/lib/offlineApp";
import { EmbedGuard } from "./EmbedGuard";
import { deviceStore, onDeviceStoreError } from "@/lib/deviceStore";
import { listenForReminderTaps } from "@/lib/reminders";

/** Keeps the page in the current company's colors (Admin → Brand). */
function CompanyColors() {
  const s = useSession();
  const hasCompany = !!s.current;
  const theme = s.current?.company.theme;
  useEffect(() => { applyTheme(rememberedTheme(), false); }, []);
  useEffect(() => { if (hasCompany) applyTheme(theme ?? null); }, [hasCompany, theme]);
  return null;
}

/** Website and installed web app: keep this build's files on the device so it opens with no signal. */
function OfflineApp() {
  useEffect(() => {
    startOfflineApp(() => toast("A new version of the app is ready.", { action: { label: "Reload", run: () => location.reload() } }));
  }, []);
  return null;
}

/** Phone app: tapping a reminder opens the talk, Home or Inspections (src/lib/reminders.ts). */
function ReminderTaps() {
  const router = useRouter();
  useEffect(() => { void listenForReminderTaps((path) => router.push(path)).catch(() => {}); }, [router]);
  return null;
}

/**
 * Loads back what the phone saved (talks waiting to upload, the talk in progress) from the app's files
 * (src/lib/deviceStore.ts); screens that already read it refresh when it's in. Website: asks the browser to keep
 * this site's storage.
 */
function DeviceStore() {
  useEffect(() => {
    onDeviceStoreError((m) => toast(m));
    void deviceStore().ready().catch(() => {});
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return <EmbedGuard><SessionProvider><DeviceStore /><CompanyColors /><OfflineApp /><ReminderTaps />{children}<Toaster /></SessionProvider></EmbedGuard>;
}
