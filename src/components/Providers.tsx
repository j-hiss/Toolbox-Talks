"use client";

import { useEffect } from "react";
import { SessionProvider, useSession } from "@/lib/session";
import { applyTheme, rememberedTheme } from "@/lib/theme";
import { Toaster, toast } from "./toast";
import { startOfflineApp } from "@/lib/offlineApp";
import { EmbedGuard } from "./EmbedGuard";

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

export function Providers({ children }: { children: React.ReactNode }) {
  return <EmbedGuard><SessionProvider><CompanyColors /><OfflineApp />{children}<Toaster /></SessionProvider></EmbedGuard>;
}
