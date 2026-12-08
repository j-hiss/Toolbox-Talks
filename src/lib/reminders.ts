"use client";

// Reminders the phone schedules for itself (no server, no texts, works offline). Only in the iPhone/Android apps;
// on the website this does nothing. Turned on per phone, with this phone's talk day and time. What to schedule comes
// from src/core/reminders.ts. Tapping one opens the app where it points: the talk (started, or resumed if one is in
// progress), Home, or Inspections.
import { Capacitor } from "@capacitor/core";
import { REMINDER_IDS, cleanTalkTime, type Reminder, type ReminderAction, type TalkTime } from "@/core/reminders";

const KEY = "tt-reminders";        // "on" | "off"; missing = never asked on this phone
const TIME_KEY = "tt-reminder-time";
const IDS = REMINDER_IDS;

export const remindersSupported = () => Capacitor.isNativePlatform();
export function remindersOn(): boolean { try { return localStorage.getItem(KEY) === "on"; } catch { return false; } }
/** This phone has said yes or no (so Home stops offering them). */
export function remindersChosen(): boolean { try { return localStorage.getItem(KEY) !== null; } catch { return true; } }
export function declineReminders() { try { localStorage.setItem(KEY, "off"); } catch { /* fine */ } }

export function readTalkTime(): TalkTime {
  try { return cleanTalkTime(JSON.parse(localStorage.getItem(TIME_KEY) || "null")); } catch { return cleanTalkTime(null); }
}
export function saveTalkTime(t: TalkTime) { try { localStorage.setItem(TIME_KEY, JSON.stringify(cleanTalkTime(t))); } catch { /* fine */ } }

/** Turn reminders on (asks the phone for permission) or off (cancels anything scheduled). */
export async function setReminders(on: boolean): Promise<boolean> {
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  if (on) {
    const p = await LocalNotifications.requestPermissions();
    if (p.display !== "granted") return false;
  } else {
    await LocalNotifications.cancel({ notifications: IDS.map((id) => ({ id })) }).catch(() => {});
  }
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* fine */ }
  return on;
}

/** Replace the scheduled reminders with these. Safe to call every time Home opens. */
export async function applyReminders(list: Reminder[]): Promise<void> {
  if (!remindersSupported() || !remindersOn()) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.cancel({ notifications: IDS.map((id) => ({ id })) }).catch(() => {});
  if (!list.length) return;
  await LocalNotifications.schedule({
    notifications: list.map((r) => ({
      id: r.id, title: r.title, body: r.body, extra: { action: r.action },
      schedule: { at: r.at, allowWhileIdle: true }, isExactNotification: false,
    })),
  });
}

// ---- Tapping a reminder ----
// The app may have been closed: the phone holds the tap until the listener is added (Providers, at start). The tap
// is kept here until a screen takes it, so Home can start the talk once it knows which one this week's is.
let waiting: ReminderAction | null = null;
const tapListeners = new Set<() => void>();
export function takeReminderTap(want: ReminderAction): boolean {
  if (waiting !== want) return false;
  waiting = null;
  return true;
}
export function onReminderTap(cb: () => void) { tapListeners.add(cb); return () => { tapListeners.delete(cb); }; }

/** Called once when the app starts (phone app only). `go` moves to a page. */
export async function listenForReminderTaps(go: (path: string) => void): Promise<void> {
  if (!remindersSupported()) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.addListener("localNotificationActionPerformed", (e) => {
    const a = (e.notification.extra as { action?: string } | undefined)?.action;
    const action: ReminderAction = a === "inspect" || a === "home" ? a : "talk";
    if (action === "inspect") { go("/inspect/"); return; }
    waiting = action === "talk" ? "talk" : null;
    go("/");
    tapListeners.forEach((l) => l());
  });
}
