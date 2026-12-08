// Which reminders the phone should have scheduled right now. Pure: the app reschedules from this every time it
// opens, so reminders always match the latest plan and records. Delivery is src/lib/reminders.ts.
//
// Talk day: each phone picks the day and time its crew usually holds the talk (Monday 6:30 AM unless changed). The
// talk reminder lands on that day, for this period and the next two, so a phone that isn't opened for a couple of
// weeks still gets its reminders. The "not done yet" nudge comes a few days later, inside the same week.
import { addDays, mondayOf } from "./weeks";
import { dueState, type TrackedCheck } from "./inspections";

/** Every id planReminders can use, so turning reminders off or rescheduling clears all of them. */
export const REMINDER_IDS = [101, 102, 103, 104, 105, 106] as const;
/** The talk reminders, in order: the next one, then the two after it. */
const TALK_IDS = [101, 105, 106] as const;

/** What tapping the reminder opens: start or resume the current talk, Home, or Inspections. */
export type ReminderAction = "talk" | "home" | "inspect";
export type Reminder = { id: number; at: Date; title: string; body: string; action: ReminderAction };

/** The day (1 = Monday … 6 = Saturday) and time this phone's crew usually holds the talk. */
export type TalkTime = { day: number; hour: number; minute: number };
export const DEFAULT_TALK_TIME: TalkTime = { day: 1, hour: 6, minute: 30 };
export const TALK_DAYS = [
  { day: 1, name: "Monday" }, { day: 2, name: "Tuesday" }, { day: 3, name: "Wednesday" },
  { day: 4, name: "Thursday" }, { day: 5, name: "Friday" }, { day: 6, name: "Saturday" },
] as const;

/** A saved talk time, or the default when it's missing or out of range. */
export function cleanTalkTime(t: Partial<TalkTime> | null | undefined): TalkTime {
  const ok = (n: unknown, lo: number, hi: number): n is number => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
  return t && ok(t.day, 1, 6) && ok(t.hour, 0, 23) && ok(t.minute, 0, 59)
    ? { day: t.day, hour: t.hour, minute: t.minute }
    : DEFAULT_TALK_TIME;
}

/** "Monday at 6:30 AM". */
export function talkTimeLabel(t: TalkTime): string {
  const day = TALK_DAYS.find((d) => d.day === t.day)?.name ?? "Monday";
  const h12 = t.hour % 12 === 0 ? 12 : t.hour % 12;
  return `${day} at ${h12}:${String(t.minute).padStart(2, "0")} ${t.hour < 12 ? "AM" : "PM"}`;
}

export type ReminderInput = {
  today: Date;
  thisWeekTitle: string | null;
  nextWeekTitle: string | null;
  crewName: string | null;       // the crew this phone usually gives talks to
  crewDone: boolean;             // that crew has had this period's talk
  expiringSoon: number;          // makeups that run out within 7 days
  /** The current talk period (every 2 or 4 weeks); null or absent = weekly. */
  period?: { start: Date; weeks: number } | null;
  /** The periods after this one, in order (the plan's next entries). Absent: next week's title only. */
  upcoming?: { start: Date; weeks: number; title: string }[];
  /** This phone's talk day and time; absent = Monday 6:30 AM. */
  talkTime?: TalkTime;
  /** The company's scheduled checklists and when each was last done (trackedChecks in src/core/inspections.ts). */
  inspections?: TrackedCheck[];
};

const at = (d: Date, h: number, m = 0) => { const x = new Date(d); x.setHours(h, m, 0, 0); return x; };

export function planReminders(i: ReminderInput): Reminder[] {
  const out: Reminder[] = [];
  const tt = cleanTalkTime(i.talkTime);
  // Weekly: the period is this week. Every 2 or 4 weeks: the reminders follow the talk period instead.
  const start = i.period ? mondayOf(i.period.start) : mondayOf(i.today);
  const weeks = i.period?.weeks ?? 1;
  const titleFor = (w: number) => (w > 1 ? "New toolbox talk" : "This week's toolbox talk");
  const talkDayOf = (monday: Date) => at(addDays(mondayOf(monday), tt.day - 1), tt.hour, tt.minute);

  // The talk reminders: this period's talk day if it's still ahead, then the periods after it, three at most.
  const talks: { at: Date; weeks: number; title: string }[] = [];
  if (i.thisWeekTitle) talks.push({ at: talkDayOf(start), weeks, title: i.thisWeekTitle });
  const next = i.upcoming ?? (i.nextWeekTitle ? [{ start: addDays(start, 7 * weeks), weeks, title: i.nextWeekTitle }] : []);
  for (const u of next) talks.push({ at: talkDayOf(u.start), weeks: u.weeks, title: u.title });
  talks.filter((t) => t.at > i.today).slice(0, TALK_IDS.length).forEach((t, n) =>
    out.push({ id: TALK_IDS[n], at: t.at, title: titleFor(t.weeks), body: t.title, action: "talk" }));

  // The nudge, in the period's last week, if this phone's crew hasn't had it: three days after the talk day at noon,
  // but no later than Friday noon; a Friday or Saturday crew gets it the same afternoon.
  const lastWeek = addDays(start, 7 * (weeks - 1));
  const nudgeDay = Math.min(tt.day + 3, 5);
  const nudge = nudgeDay > tt.day ? at(addDays(lastWeek, nudgeDay - 1), 12) : at(addDays(lastWeek, tt.day - 1), 15);
  if (!i.crewDone && i.thisWeekTitle && i.today < nudge) {
    out.push({ id: 102, at: nudge, title: "Toolbox talk not done yet", body: `${i.crewName ?? "Your team"} still needs ${weeks > 1 ? "this period's" : "this week's"} talk: ${i.thisWeekTitle}`, action: "talk" });
  }
  // Next morning 7 AM: makeups about to run out.
  if (i.expiringSoon > 0) {
    out.push({ id: 103, at: at(addDays(i.today, 1), 7), title: "Makeups running out", body: `${i.expiringSoon} missed ${i.expiringSoon === 1 ? "talk runs" : "talks run"} out within a week. Give the makeup from Home.`, action: "home" });
  }
  // 6:45 AM, today if it's still early, else tomorrow: the checks due by then (daily ones done today come due again).
  if (i.inspections?.length) {
    const early = at(i.today, 6, 45);
    const when = i.today < early ? early : at(addDays(i.today, 1), 6, 45);
    const due = i.inspections.filter((c) => dueState(c.when, c.last, when).due).map((c) => c.title);
    if (due.length) {
      const names = due.length <= 2 ? due.join(" and ") : `${due.slice(0, 2).join(", ")} and ${due.length - 2} more`;
      out.push({ id: 104, at: when, title: due.length === 1 ? "Inspection due" : `${due.length} inspections due`, body: `${names}. Open Inspections to do ${due.length === 1 ? "it" : "them"}.`, action: "inspect" });
    }
  }
  return out.filter((r) => r.at > i.today);
}
