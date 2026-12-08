"use client";

// Talk-day reminders on Home (phone app only): the one-time offer near the top, and the switch with this phone's talk
// day and time at the bottom. Scheduling: src/core/reminders.ts (what) and src/lib/reminders.ts (the phone).
import { TALK_DAYS, talkTimeLabel, type TalkTime } from "@/core/reminders";
import { Button, inputClass } from "./ui";

/** Offered once per phone, until it says yes or no. */
export function ReminderOffer({ talkTime, onYes, onNo }: { talkTime: TalkTime; onYes: () => void; onNo: () => void }) {
  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface p-4 shadow-card" aria-labelledby="reminder-offer">
      <h2 id="reminder-offer" className="font-semibold">Get a reminder on talk day?</h2>
      <p className="mt-1 text-sm text-muted">
        This phone will remind you {talkTimeLabel(talkTime)} with that week&apos;s talk (tap it to start), and again a few
        days later if your team hasn&apos;t had it. You can change the day and time at the bottom of Home.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={onYes}>Turn on reminders</Button>
        <Button size="sm" variant="ghost" onClick={onNo}>Not now</Button>
      </div>
    </section>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

export function ReminderSettings({ on, onToggle, talkTime, onTime }: {
  on: boolean;
  onToggle: (on: boolean) => void;
  talkTime: TalkTime;
  onTime: (t: TalkTime) => void;
}) {
  return (
    <div>
      <label className="flex min-h-11 items-center justify-between gap-3">
        <span><b>Reminders on this phone</b>
          <small className="block text-muted">{on
            ? `${talkTimeLabel(talkTime)}: the talk · a few days later if your team hasn't had it · makeups running out`
            : "Talk day: the talk · a nudge if your team hasn't had it · makeups running out"}</small>
        </span>
        <input type="checkbox" className="h-6 w-6 accent-[var(--brand)]" checked={on} onChange={(e) => onToggle(e.target.checked)} />
      </label>
      {on && (
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted">Talk day
            <select className={`${inputClass} w-40`} value={talkTime.day} onChange={(e) => onTime({ ...talkTime, day: Number(e.target.value) })}>
              {TALK_DAYS.map((d) => <option key={d.day} value={d.day}>{d.name}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted">Time
            <input type="time" className={`${inputClass} w-36`} value={`${pad(talkTime.hour)}:${pad(talkTime.minute)}`}
              onChange={(e) => {
                const [h, m] = e.target.value.split(":").map(Number);
                if (Number.isInteger(h) && Number.isInteger(m)) onTime({ ...talkTime, hour: h, minute: m });
              }} />
          </label>
        </div>
      )}
    </div>
  );
}
