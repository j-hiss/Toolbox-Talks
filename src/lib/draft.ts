"use client";

// The talk in progress, saved on the phone after every change so closing the app or losing signal mid-talk
// doesn't lose signatures. One draft per company on this device.
import { useSyncExternalStore } from "react";
import type { Signature } from "@/core/record";
import type { LanguageId } from "@/core/languages";
import { readLastSetup } from "./lastSetup";
import type { SinceLastDraft } from "./sinceLast";
import { emptyPlan, PRETASK_TALK_ID, type PretaskPlan } from "@/core/pretask";
import { readSiteEmergency } from "./lastSetup";
import { deviceStore } from "./deviceStore";

export type TalkDraft = {
  clientId: string;
  companyId: string;
  talkId: string | null;          // null = still choosing which missed week to make up
  lang: LanguageId;
  step: "makeup" | "read" | "plan" | "crew" | "sign";
  /** "daily": a daily pre-task plan (plan → who's here → sign), never part of the weekly talk. */
  kind: "weekly" | "daily";
  /** The plan being filled in, for a daily pre-task plan. */
  pretask: PretaskPlan | null;
  /** Set when this talk makes up a missed week. The record still gets today's real date, week and GPS. */
  /** The past talk period being made up: its first Monday, first week number, and length in weeks (1 = weekly). */
  makeup: { weekStart: string; weekNumber: number; weeks?: number } | null;
  makeupPick: string;             // one of MAKEUP_REASONS
  makeupNote: string;
  presenterId: string;
  teamId: string;                 // team id, "all", "needs", or "" for none
  /** For teamId "needs": the people who still needed the talk when the roster was chosen (kept for offline). */
  needIds: string[] | null;
  jobsiteId: string;
  present: Record<string, boolean>;
  /** People added on the spot (not on the roster), with the company they work for if given. */
  walkins: Walkin[];
  signatures: Record<string, Signature>;
  presenterSignature: Signature | null;
  gps: { latitude: number; longitude: number; accuracyMeters: number } | null;
  startedAt: string;
  /** A line or two for this site today, read to the crew. */
  siteNotes: string;
  /** The heat check for this talk; reminder_read once the heat reminder was part of what was read. */
  heat: { max_heat_index_f: number; level: string; reminder_read: boolean; checked_at: string; source: string; place: string } | null;
  /** For outdoor and mixed work: the weather service forecast for the spot, saved with the record (migration 0057). */
  weather: import("@/core/weatherRecord").WeatherRecord | null;
  /** The place that weather was checked for (weatherPlaceKey); not saved on the record. */
  weatherAt?: string | null;
  /** Things the crew raised, logged before saving. */
  issues: DraftIssue[];
  /** Optional crew photo (shrunk JPEG data URL) and when it was taken. */
  photo: { image: string; takenAt: string } | null;
  /** Optional photo of a paper sign-in sheet (never counts as anyone signing). */
  sheet: { image: string; takenAt: string } | null;
  /** The "Since last talk" section (safety log), once loaded; undefined = not loaded or not used. */
  sinceLast?: SinceLastDraft;
  /** Crew signing on their own phones is on for this talk (src/components/CrewCheckin.tsx). */
  phoneSigning?: boolean;
  /** Roster keys whose phone signature this talk already took (or turned away), so it never comes back. */
  phoneTaken?: string[];
};

export type Walkin = { name: string; company: string };

export type DraftIssue = { clientId: string; description: string; ownerId: string; dueDate: string };

const key = (companyId: string) => `tt-draft-${companyId}`;
const listeners = new Set<() => void>();
// The phone app loads saved work back from its files at start; read again when it has (./deviceStore.ts).
if (typeof window !== "undefined") deviceStore().onLoaded(() => listeners.forEach((l) => l()));
const cache = new Map<string, { raw: string | null; draft: TalkDraft | null }>();

export function readDraft(companyId: string): TalkDraft | null {
  let raw: string | null = null;
  try { raw = deviceStore().getItem(key(companyId)); } catch { /* no storage */ }
  const hit = cache.get(companyId);
  if (hit && hit.raw === raw) return hit.draft;
  let draft: TalkDraft | null = null;
  try { draft = raw ? upgrade(JSON.parse(raw)) : null; } catch { draft = null; }
  cache.set(companyId, { raw, draft });
  return draft;
}

/** Drafts saved by an earlier version of the app (free talk picking) become a makeup choice or carry on as is. */
function upgrade(raw: unknown): TalkDraft {
  const d = raw as Omit<Partial<TalkDraft>, "step"> & Omit<TalkDraft, "step" | "makeup" | "makeupPick" | "makeupNote" | "needIds" | "siteNotes" | "heat" | "issues" | "photo" | "sheet" | "walkins" | "kind" | "pretask"> & { step: string; walkins?: (string | Walkin)[] };
  const step = (d.step === "pick" ? (d.talkId ? "read" : "makeup") : d.step) as TalkDraft["step"];
  return { ...d, makeup: d.makeup ?? null, makeupPick: d.makeupPick ?? "", makeupNote: d.makeupNote ?? "", needIds: d.needIds ?? null, siteNotes: d.siteNotes ?? "", heat: d.heat ?? null, weather: d.weather ?? null, issues: d.issues ?? [], photo: d.photo ?? null, sheet: d.sheet ?? null, kind: d.kind ?? "weekly", pretask: d.pretask ?? null,
    walkins: (d.walkins ?? []).map((w) => (typeof w === "string" ? { name: w, company: "" } : w)), step };
}

export function writeDraft(d: TalkDraft) {
  try { deviceStore().setItem(key(d.companyId), JSON.stringify(d)); } catch { /* full storage (website): keeps working in memory */ }
  cache.set(d.companyId, { raw: JSON.stringify(d), draft: d });
  listeners.forEach((l) => l());
}

export function clearDraft(companyId: string) {
  try { deviceStore().removeItem(key(companyId)); } catch { /* fine */ }
  cache.delete(companyId);
  listeners.forEach((l) => l());
}

/** Start this week's talk (talkId), or a makeup (talkId null: the presenter picks the missed week first). */
export function newDraft(companyId: string, talkId: string | null, jobsiteId = ""): TalkDraft {
  const last = readLastSetup(companyId); // same presenter and crew as last time on this phone
  const d: TalkDraft = {
    clientId: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    companyId,
    talkId,
    lang: "en",
    step: talkId ? "read" : "makeup",
    makeup: null,
    makeupPick: "",
    makeupNote: "",
    presenterId: last?.presenterId ?? "",
    teamId: last?.teamId ?? "",
    needIds: null,
    jobsiteId: jobsiteId || last?.jobsiteId || "",
    present: {},
    walkins: [],
    signatures: {},
    presenterSignature: null,
    gps: null,
    startedAt: new Date().toISOString(),
    siteNotes: "",
    heat: null,
    weather: null,
    issues: [],
    photo: null,
    sheet: null,
    kind: "weekly",
    pretask: null,
  };
  writeDraft(d);
  return d;
}

/** Start today's daily pre-task plan: same crew and place as last time, the site's meeting point filled in. */
export function newDailyDraft(companyId: string, jobsiteId = ""): TalkDraft {
  const d = newDraft(companyId, PRETASK_TALK_ID, jobsiteId);
  const site = readSiteEmergency(companyId, d.jobsiteId);
  const daily: TalkDraft = { ...d, kind: "daily", step: "plan", pretask: { ...emptyPlan(), muster: site?.muster ?? "", emergency: site?.emergency ?? "" } };
  writeDraft(daily);
  return daily;
}

/**
 * Start a makeup already pointed at a week and the people who owe it (from Reports or Home), so the presenter only
 * picks a reason, reads, and collects signatures.
 */
export function newMakeupDraft(companyId: string, m: { weekStart: string; weekNumber: number; weeks?: number; talkId: string; personIds: string[] }, jobsiteId = ""): TalkDraft {
  const d = newDraft(companyId, m.talkId, jobsiteId);
  const out: TalkDraft = { ...d, step: "makeup", makeup: { weekStart: m.weekStart, weekNumber: m.weekNumber, weeks: m.weeks ?? 1 }, teamId: m.personIds.length ? "needs" : d.teamId, needIds: m.personIds.length ? m.personIds : null };
  writeDraft(out);
  return out;
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };

export function useDraft(companyId: string): TalkDraft | null {
  return useSyncExternalStore(subscribe, () => readDraft(companyId), () => null);
}
