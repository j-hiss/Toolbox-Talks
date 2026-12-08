"use client";

// Home: this week's talk from the company's own 52-week plan (locked for the week: every crew gives the same one),
// plus a way to make up a missed week.
import { PasswordSetting } from "@/components/PasswordSetting";
import { PlatformLink } from "@/components/PlatformLink";
import { useTalkLookup } from "@/lib/library";
import { TopicChip, TopicIcon } from "@/components/TopicIcon";
import { InspectionsCard, useTrackedChecks } from "@/components/InspectionsCard";
import { climateFor } from "@/core/climate";
import { parseDay, periodLabel } from "@/core/weeks";
import { weekNumbers } from "@/core/plan";
import { talkText } from "@/core/talks";
import { INDUSTRIES } from "@/core/industries";
import Link from "next/link";
import { useSession } from "@/lib/session";
import { canAdmin, canPresent, canReport, type Membership } from "@/lib/data/types";
import { EmployeeHome } from "@/components/EmployeeHome";
import { ReportHazard } from "@/components/Hazards";
import { SignatureRule } from "@/components/Logo";
import { TrainingAlert } from "@/components/TrainingAlert";
import { RequireCompany } from "@/components/Guard";
import { JobsitePicker, readChosenJobsite } from "@/components/JobsitePicker";
import { newDailyDraft, newDraft, useDraft } from "@/lib/draft";
import { useOutbox } from "@/lib/useOutbox";
import { usePlan } from "@/lib/usePlan";
import { readLastSetup } from "@/lib/lastSetup";
import { GettingStarted, MomentumHero, WeekStatusCard, useHomeStatus } from "@/components/HomeCards";
import { workSettingFor } from "@/core/worksetting";
import { WeatherCard } from "@/components/Weather";
import type { Jobsite } from "@/lib/data/types";
import { useEffect, useState } from "react";
import { planReminders } from "@/core/reminders";
import { applyReminders, declineReminders, onReminderTap, readTalkTime, remindersChosen, remindersOn, remindersSupported, saveTalkTime, setReminders, takeReminderTap } from "@/lib/reminders";
import { ReminderOffer, ReminderSettings } from "@/components/Reminders";
import { toast } from "@/components/toast";
import { useRouter } from "next/navigation";
import { Button, GroupHeading, Notice, Shell } from "@/components/ui";

export default function HomePage() {
  return <RequireCompany>{(m) => (m.access === "employee" ? <EmployeeHome m={m} /> : <Home m={m} />)}</RequireCompany>;
}

function Home({ m }: { m: Membership }) {
  const s = useSession();
  const co = m.company;
  const climate = climateFor(co.zip);
  const { plan, week, input } = usePlan(co);
  const findTalk = useTalkLookup();
  const talk = findTalk(week?.talkId);
  const text = talk ? talkText(talk, "en").text : undefined;
  const nextIdx = week ? plan.indexOf(week) + 1 : 0;
  const upcoming = plan.slice(nextIdx, nextIdx + 4).flatMap((w) => { const t = findTalk(w.talkId); return t ? [{ w, t }] : []; });
  const industry = INDUSTRIES.find((i) => i.id === co.industry)?.name;
  const router = useRouter();
  const draft = useDraft(co.id);
  const outbox = useOutbox(co.id);
  const draftTitle = draft?.kind === "daily" ? "Daily pre-task plan" : draft?.talkId ? findTalk(draft.talkId)?.content.en.title : null;
  const st = useHomeStatus(co, input, outbox.items.length);
  const [site, setSite] = useState<Jobsite | null>(null);
  const isAdmin = canAdmin(m.access);
  const last = readLastSetup(co.id);
  const lastCrew = last?.teamId === "all" ? "All teams" : st?.teams.find((t) => t.id === last?.teamId)?.name;
  const [remind, setRemind] = useState(() => remindersOn());
  const [talkTime, setTalkTime] = useState(() => readTalkTime());
  const [offer, setOffer] = useState(() => remindersSupported() && !remindersChosen());
  const toggleReminders = async (on: boolean) => {
    const now = await setReminders(on).catch(() => false);
    if (on && !now) { declineReminders(); toast("Notifications are off for this app. Turn them on in the phone's Settings, then try again."); }
    setRemind(now); setOffer(false);
  };
  const changeTalkTime = (t: typeof talkTime) => { saveTalkTime(t); setTalkTime(readTalkTime()); };
  const tracked = useTrackedChecks(co.id, co.industry);
  const nextWeek = plan[nextIdx];
  const crewGrid = st?.week.find((g) => g.teamId === (last?.teamId || null))?.weeks[0]?.tally;
  // Keep this phone's reminders matching the latest plan and records (phone app only; nothing on the website).
  useEffect(() => {
    // Wait for the inspections list (or this phone's saved copy) so rescheduling never drops an inspection reminder.
    if (!st || !remind || tracked === null) return;
    void applyReminders(planReminders({
      today: new Date(),
      thisWeekTitle: talk?.content.en.title ?? null,
      nextWeekTitle: findTalk(nextWeek?.talkId)?.content.en.title ?? null,
      upcoming: upcoming.map(({ w, t }) => ({ start: w.monday, weeks: w.weeks, title: t.content.en.title })),
      talkTime,
      crewName: lastCrew ?? null,
      crewDone: !!crewGrid && crewGrid.expected > 0 && crewGrid.on_time >= crewGrid.expected,
      expiringSoon: st.expiringSoon,
      period: week ? { start: week.monday, weeks: week.weeks } : null,
      inspections: tracked,
    })).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st, remind, talk?.id, nextWeek?.key, tracked, talkTime]);
  const start = (talkId: string | null) => {
    newDraft(co.id, talkId, readChosenJobsite(co.id) ?? "");
    router.push("/talk/");
  };
  // A tapped talk reminder: carry on with the talk in progress, or start this period's talk.
  const canStart = !!(week && talk && canPresent(m.access));
  useEffect(() => {
    const go = () => {
      if (!canStart || !takeReminderTap("talk")) return;
      if (draft) router.push("/talk/");
      else start(week!.talkId);
    };
    go();
    return onReminderTap(go);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canStart, !!draft]);

  return (
    <Shell>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {s.memberships.length > 1 ? (
          <select
            aria-label="Company"
            className="rounded-md border border-line bg-surface px-3 py-1 font-semibold"
            value={co.id}
            onChange={(e) => s.setCurrent(e.target.value)}
          >
            {s.memberships.map((x) => <option key={x.company.id} value={x.company.id}>{x.company.name}</option>)}
          </select>
        ) : null}
        <span className="rounded-md border border-line px-3 py-1 text-muted">{industry}</span>
        <span className="rounded-md border border-line px-3 py-1 text-muted">{climate.state ? climate.label : "No ZIP set"}</span>
        {s.trainer && <Link href="/trainer/" className="rounded-md border border-line px-3 py-1 font-semibold">Trainer portal ›</Link>}
        {s.partner && <Link href="/partner/" className="rounded-md border border-line px-3 py-1 font-semibold">Partner portal ›</Link>}
      </div>

      {outbox.items.length > 0 && (
        <div className="mt-4">
          <Notice>
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span>{outbox.items.length === 1 ? "1 talk is" : `${outbox.items.length} talks are`} saved on this phone, waiting for signal to upload.</span>
              <Button size="sm" variant="ghost" disabled={outbox.busy} onClick={() => outbox.upload()}>{outbox.busy ? "Uploading…" : "Upload now"}</Button>
            </span>
          </Notice>
        </div>
      )}

      {draft && (
        <div className="mt-4">
          <Notice>
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span>{draft.kind === "daily" ? "In progress" : "Talk in progress"}{draftTitle ? `: ${draftTitle}` : ""}.</span>
              <Button size="sm" onClick={() => router.push("/talk/")}>Resume</Button>
            </span>
          </Notice>
        </div>
      )}

      {offer && canPresent(m.access) && (
        <ReminderOffer talkTime={talkTime} onYes={() => void toggleReminders(true)} onNo={() => { declineReminders(); setOffer(false); }} />
      )}

      {/* One column on phones; on a big screen the week sits on the left and the jobsite, weather and what's coming on the right. */}
      <div className="lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <div>
      {week && talk && text ? (
        <section className="mt-4">
          {/* The one bold thing on Home: this week's talk, as an entry in the year's record. */}
          <div className="overflow-hidden rounded-2xl bg-surface shadow-hero">
            <div className="band-hero px-5 pt-4 pb-4 text-band-ink">
              <p className="flex items-end justify-between gap-3">
                <span className="flex items-baseline gap-1.5">
                  <span className="text-sm font-semibold opacity-80">{week.weeks > 1 ? "Weeks" : "Week"}</span>
                  <b className="font-display text-[34px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">{weekNumbers(week).replace(/^Weeks? /, "")}</b>
                  <span className="text-sm font-semibold opacity-80">of 52</span>
                </span>
                <span className="pb-0.5 text-sm font-semibold tabular-nums opacity-90">{periodLabel(week.monday, week.weeks)}</span>
              </p>
              <div className="mt-3 flex h-1 gap-px overflow-hidden rounded-full" aria-hidden>
                <span className="bg-current opacity-50" style={{ flex: week.n - 1 }} />
                <span className="bg-current" style={{ flex: week.weeks }} />
                <span className="bg-current opacity-15" style={{ flex: 52 - (week.n - 1) - week.weeks }} />
              </div>
            </div>
            <div className="px-5 pt-5">
              <TopicChip talk={talk} />
              <h1 className="mt-2 font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.03em] text-balance">{text.title}</h1>
              <SignatureRule className="mt-3" />
            </div>
            <div className="px-5 pt-4 pb-5">
              <p className="leading-relaxed">{text.hook}</p>
              <p className="mt-2 text-sm text-muted">{talk.code} · about {talk.minutes} min to read aloud · same talk for every team {week.weeks > 1 ? `through ${periodLabel(week.monday, week.weeks).split(" – ")[1]}` : "this week"}</p>
              {canPresent(m.access) && <div className="mt-4 flex flex-col gap-2">
                <Button size="lg" onClick={() => start(week.talkId)}>Start this talk</Button>
                {lastCrew && <p className="text-center text-sm text-muted">Set up like last time: {lastCrew}</p>}
                {/* Only when someone owes a past talk (or the status hasn't loaded, offline). */}
                {(!st || st.owed > 0) && <Button variant="soft" onClick={() => start(null)}>Make up a missed talk</Button>}
                {/* The daily pre-task plan: its own record, separate from the weekly talk (Admin → Company turns it on). */}
                {co.daily_enabled && <Button variant="ghost" onClick={() => { newDailyDraft(co.id, readChosenJobsite(co.id) ?? ""); router.push("/talk/"); }}>Start today&apos;s pre-task plan</Button>}
              </div>}
            </div>
          </div>
          {st && <MomentumHero st={st} />}
          {st && <WeekStatusCard st={st} isAdmin={canReport(m.access)} onMakeup={canPresent(m.access) ? () => start(null) : undefined} />}
          {isAdmin && st && <GettingStarted st={st} companyId={co.id} myUserId={s.user?.id ?? null} />}
        </section>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {isAdmin && st && <GettingStarted st={st} companyId={co.id} myUserId={s.user?.id ?? null} />}
          <Notice>
            Your 52-week plan starts the week of {parseDay(co.program_start).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.
          </Notice>
        </div>
      )}

      <InspectionsCard tracked={tracked} />
      <Link href="/me/" className="mt-3 flex items-center justify-between rounded-xl bg-surface px-4 py-3 shadow-card">
        <span><b className="block">My record</b><small className="text-muted">Your own talks, inspections and fixes</small></span>
        <span aria-hidden className="text-muted">›</span>
      </Link>
      <PlatformLink />
      {canAdmin(m.access) && <TrainingAlert companyId={co.id} />}
      {!co.zip && canAdmin(m.access) && (
        <div className="mt-4">
          <Notice>Add your ZIP code in <Link className="font-semibold text-brand-text underline underline-offset-2" href="/admin/#company">Admin</Link> so heat, cold and storm talks land in the right weeks.</Notice>
        </div>
      )}

      </div>
      <div className="lg:mt-4">
      <JobsitePicker companyId={co.id} isAdmin={isAdmin} onChange={setSite} />
      <WeatherCard key={site?.id ?? "none"} site={site} setting={workSettingFor(co, site)} />

      {upcoming.length > 0 && (
        <section>
          <GroupHeading>Coming up</GroupHeading>
          <ul className="mt-3 flex flex-col gap-2">
            {upcoming.map(({ w, t }) => (
              <li key={w.key} className="flex items-center gap-3 rounded-xl bg-surface shadow-card px-3 py-3">
                <span aria-hidden className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-soft text-brand-text">
                  <span className="text-[10px] font-semibold leading-none">Week</span>
                  <b className="font-display text-[19px] font-extrabold leading-tight tabular-nums">{w.n}</b>
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block leading-snug">{t.content.en.title}</b>
                  <small className="text-muted"><span className="sr-only">{weekNumbers(w)}, </span>{periodLabel(w.monday, w.weeks)} · {t.code}</small>
                </span>
                <TopicIcon talk={t} size={32} />
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>
      </div>

      <div className="mt-6"><ReportHazard companyId={co.id} userId={s.user?.id ?? null} /></div>

      <div className="mt-10 border-t border-line pt-4 text-sm">
        {remindersSupported() ? (
          <ReminderSettings on={remind} onToggle={(on) => void toggleReminders(on)} talkTime={talkTime} onTime={changeTalkTime} />
        ) : (
          <p className="text-muted">Talk-day reminders on the phone (tap one to start the talk) come with the iPhone and Android app.</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted">
        <span>Signed in as {s.user?.email}</span>
        <div className="flex gap-2">
          <Link href="/setup/" className="rounded-md border border-line px-2.5 py-1.5 font-semibold text-fg">New company</Link>
          <PasswordSetting email={s.user?.email} />
          <Button size="sm" variant="ghost" onClick={() => s.signOut()}>Sign out</Button>
        </div>
      </div>
    </Shell>
  );
}
