"use client";

// Admin → Training: each person's training cards (forklift, OSHA 10, first aid...), what each job title needs, and
// what's expiring, expired or missing. Expiry dates are typed from the card; the app never works one out from a rule.
// Cards are append-only: a renewal is a new card, a mistake is withdrawn with a reason. Status: src/core/certs.ts.
// The company's own trainings and its trainers' (migration 0053) show beside the common ones everywhere a type is picked.
import { useEffect, useMemo, useState } from "react";
import { EXPIRING_DAYS, personTraining, trainingSummary, type CertState, type TrainingRow } from "@/core/certs";
import { CERT_TYPES, certTypeName } from "@/content/certTypes";
import { titleOf } from "@/core/presenters";
import { addCert, cardUrl, listCerts, listRequirements, setRequirement, withdrawCert, type StoredCert } from "@/lib/data/certs";
import type { CertRequirement } from "@/core/certs";
import type { Person, Role } from "@/lib/data/types";
import { Avatar, Button, ConfirmButton, GroupHeading, Loading, Notice, Sheet, inputClass } from "./ui";
import { toast } from "./toast";
import { CardForm } from "./CardForm";
import { CourseManager } from "./OwnCourses";
import { activeCourses, type TrainingCourse } from "@/core/courses";
import { trainingsForCompany } from "@/lib/data/courses";
import { TrainersSection } from "./Trainers";

export const CERT_CHIP: Record<CertState, { label: string; tone: string }> = {
  current: { label: "Current", tone: "bg-ok-bg text-ok-text" },
  expiring: { label: "Expiring", tone: "bg-caution-bg text-caution-text" },
  expired: { label: "Expired", tone: "bg-warn text-warn-ink" },
  missing: { label: "Missing", tone: "border border-dashed border-warn text-warn-text" },
};
const day = (iso: string | null) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "");
const rowName = (r: TrainingRow, courses: TrainingCourse[]) => certTypeName(r.cert_type, r.cert?.custom_name ?? r.name ?? "", courses);

export function Training({ companyId, people, roles, canEdit = true }: { companyId: string; people: Person[]; roles: Role[]; canEdit?: boolean }) {
  const [certs, setCerts] = useState<StoredCert[] | null>(null);
  const [courses, setCourses] = useState<TrainingCourse[]>([]);
  const [reqs, setReqs] = useState<CertRequirement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [onlyAttention, setOnlyAttention] = useState(false);
  const [open, setOpen] = useState<Person | null>(null);
  const today = useMemo(() => new Date(), []);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    let live = true;
    Promise.all([listCerts(companyId), listRequirements(companyId), trainingsForCompany(companyId).catch(() => [] as TrainingCourse[])])
      .then(([c, r, k]) => { if (live) { setCerts(c); setReqs(r); setCourses(k); setError(null); } })
      .catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => { live = false; };
  }, [companyId, version]);

  if (!certs) return error ? <Notice tone="error">{error}</Notice> : <Loading />;
  const sum = trainingSummary(people, certs, reqs, today);
  const shown = [...people].filter((p) => !onlyAttention || sum.needAttention.includes(p.id)).sort((a, b) => a.full_name.localeCompare(b.full_name));

  return (
    <>
      <p className="text-sm text-muted">Each person&apos;s training cards, and what their job title needs. Type the expiry date printed on the card; cards with no expiry stay current.</p>
      <p className="mt-3 text-sm tabular-nums">
        <b>{sum.current}</b> current · <b className={sum.expiring ? "text-caution-text" : ""}>{sum.expiring}</b> expiring within {EXPIRING_DAYS} days · <b className={sum.expired ? "text-warn-text" : ""}>{sum.expired}</b> expired · <b className={sum.missing ? "text-warn-text" : ""}>{sum.missing}</b> missing
      </p>
      <label className="mt-2 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={onlyAttention} onChange={(e) => setOnlyAttention(e.target.checked)} /> Only people who need attention ({sum.needAttention.length})</label>

      <ul className="mt-2 flex flex-col gap-2 lg:grid lg:grid-cols-2">
        {shown.map((p) => {
          const rows = personTraining(p.id, p.role_id, certs, reqs, today);
          return (
            <li key={p.id}>
              <button className="flex w-full gap-3 rounded-xl bg-surface shadow-card p-3 text-left text-sm" onClick={() => setOpen(p)} aria-label={`Training for ${p.full_name}`}>
                <Avatar name={p.full_name} size={36} />
                <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2"><b>{p.full_name}</b><small className="text-muted">{titleOf(p, roles)}</small></span>
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  {rows.length === 0 ? <small className="text-muted">No cards on file</small> : rows.map((r) => (
                    <span key={`${r.cert_type}${r.cert?.id ?? ""}`} className={`rounded px-2 py-0.5 text-xs font-semibold ${CERT_CHIP[r.state].tone}`}>{rowName(r, courses)}{r.state !== "current" ? ` · ${CERT_CHIP[r.state].label}` : ""}</span>
                  ))}
                </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && <p className="mt-3 text-sm text-muted">{onlyAttention ? "Everyone's cards are current." : "Add people first."}</p>}

      <TitleNeeds companyId={companyId} roles={roles} reqs={reqs} courses={courses} reload={reload} />
      <CourseManager ownerKind="company" owner={companyId} courses={courses.filter((c) => c.owner_company === companyId)} canEdit={canEdit} reload={reload}
        intro="Trainings that aren't on the common list: an equipment checkout, a manufacturer's install course, a site orientation. Give them yourself here, or have a trainer give them: your own staff can be invited as trainers under Trainers below, the same as an outside trainer." />
      {courses.some((c) => !c.owner_company) && (
        <section aria-label="Trainings your trainers give" className="mt-4 text-sm">
          <p className="font-semibold">Trainings your trainers give</p>
          <ul className="mt-1 list-disc pl-5 text-muted">{activeCourses(courses.filter((c) => !c.owner_company)).map((c) => <li key={c.code}>{c.name}</li>)}</ul>
          <p className="mt-1 text-xs text-muted">Made by your trainers. You can require them for a job title; cards for them come from the trainer and you approve each one.</p>
        </section>
      )}
      <TrainersSection companyId={companyId} people={people} roles={roles} onApproved={reload} />
      {open && <PersonSheet companyId={companyId} person={open} roles={roles} certs={certs} reqs={reqs} courses={courses} today={today} onClose={() => setOpen(null)} reload={reload} />}
    </>
  );
}

function PersonSheet({ companyId, person, roles, certs, reqs, courses, today, onClose, reload }: {
  companyId: string; person: Person; roles: Role[]; certs: StoredCert[]; reqs: CertRequirement[]; courses: TrainingCourse[]; today: Date; onClose: () => void; reload: () => void;
}) {
  const rows = personTraining(person.id, person.role_id, certs, reqs, today);
  const history = certs.filter((c) => c.person_id === person.id);
  // A company enters cards for its own trainings; a trainer's training comes in from the trainer for approval.
  const ownGivable = courses.filter((c) => c.owner_company === companyId);
  const [msg, setMsg] = useState<string | null>(null);
  const [why, setWhy] = useState<Record<string, string>>({});
  const open = async (path: string) => { try { window.open(await cardUrl(path), "_blank", "noopener"); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); } };
  return (
    <Sheet title={person.full_name} open onClose={onClose}>
      <p className="text-sm text-muted">{titleOf(person, roles)}</p>
      <ul className="mt-3 flex flex-col gap-1.5">
        {rows.length === 0 && <li className="text-sm text-muted">No cards on file, and their job title doesn&apos;t need any.</li>}
        {rows.map((r) => (
          <li key={`${r.cert_type}${r.cert?.id ?? ""}`} className="flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 text-sm">
            <span className="min-w-0"><b className="block">{rowName(r, courses)}</b>
              <small className="text-muted">{r.cert ? (r.cert.expires_on ? `Expires ${day(r.cert.expires_on)}` : "No expiry on the card") : "Needed for their job title"}{r.required ? "" : " · not required"}</small></span>
            <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${CERT_CHIP[r.state].tone}`}>{CERT_CHIP[r.state].label}</span>
          </li>
        ))}
      </ul>

      <GroupHeading>Add a card</GroupHeading>
      <CardForm initialType={rows.find((r) => r.state === "missing" && (!r.cert_type.startsWith("c_") || ownGivable.some((c) => c.code === r.cert_type)))?.cert_type} courses={ownGivable} onSave={async (c, file) => {
        await addCert(companyId, { personId: person.id, ...c }, file);
        toast(`${certTypeName(c.certType, c.customName)} added for ${person.full_name}`);
        reload();
      }} />
      {msg && <div className="mt-2"><Notice tone="error">{msg}</Notice></div>}

      {history.length > 0 && (
        <>
          <GroupHeading aside={`${history.length}`}>On file</GroupHeading>
          <ul className="mt-3 flex flex-col gap-2">
            {history.map((c) => (
              <li key={c.id} className={`rounded-lg p-3 text-sm ${c.withdrawn_at ? "opacity-60" : "bg-surface shadow-card"}`}>
                <b>{certTypeName(c.cert_type, c.custom_name)}</b>{c.submission_id && <span className="ml-2 rounded bg-brand-soft px-1.5 py-0.5 text-xs font-semibold text-brand-text">Sent in by a trainer</span>}
                <p className="text-muted">{[c.issued_on && `Issued ${day(c.issued_on)}`, c.expires_on ? `expires ${day(c.expires_on)}` : "no expiry", c.note].filter(Boolean).join(" · ")}</p>
                {c.withdrawn_at && <p className="text-muted">Withdrawn: {c.withdrawn_reason}</p>}
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {c.card_path && <Button size="sm" variant="ghost" onClick={() => open(c.card_path!)}>Open card</Button>}
                  {!c.withdrawn_at && (
                    <>
                      <input aria-label={`Why withdraw ${certTypeName(c.cert_type, c.custom_name)}`} placeholder="Why withdraw (e.g. wrong person)" className={`${inputClass} flex-1 py-2`} value={why[c.id] ?? ""} onChange={(e) => setWhy((w) => ({ ...w, [c.id]: e.target.value }))} />
                      <ConfirmButton label="Withdraw" disabled={!why[c.id]?.trim()} onConfirm={async () => {
                        try { await withdrawCert(companyId, c.id, why[c.id]); toast("Withdrawn. It stays on file."); reload(); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
                      }} />
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}

function TitleNeeds({ companyId, roles, reqs, courses, reload }: { companyId: string; roles: Role[]; reqs: CertRequirement[]; courses: TrainingCourse[]; reload: () => void }) {
  const [roleId, setRoleId] = useState("");
  const role = roles.find((r) => r.id === roleId);
  // Shows the tick at once; the saved list catches up on reload (and an error puts the tick back).
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const toggle = async (certType: string, on: boolean) => {
    const k = `${roleId}|${certType}`;
    setLocal((l) => ({ ...l, [k]: on }));
    try { await setRequirement(companyId, roleId, certType, on); reload(); }
    catch (e) { setLocal((l) => ({ ...l, [k]: !on })); toast(e instanceof Error ? e.message : String(e), { tone: "error" }); }
  };
  const counts = new Map(roles.map((r) => [r.id, reqs.filter((q) => q.role_id === r.id).length]));
  return (
    <section aria-label="What each job title needs" className="mt-6">
      <GroupHeading>What each job title needs</GroupHeading>
      <p className="mt-1 text-sm text-muted">Pick a job title, then tick the training it needs. Anyone with that title shows &quot;Missing&quot; until a card is on file.</p>
      <select aria-label="Job title" className={`${inputClass} mt-2`} value={roleId} onChange={(e) => setRoleId(e.target.value)}>
        <option value="">Choose a job title</option>
        {[...roles].sort((a, b) => a.name.localeCompare(b.name)).map((r) => <option key={r.id} value={r.id}>{r.name}{counts.get(r.id) ? ` (${counts.get(r.id)})` : ""}</option>)}
      </select>
      {role && (
        <ul className="mt-2 flex flex-col gap-1">
          {[...courses.filter((c) => !c.retired || reqs.some((q) => q.role_id === role.id && q.cert_type === c.code)).map((c) => ({ id: c.code, name: c.retired ? `${c.name} (retired)` : c.name })), ...CERT_TYPES].map((c) => {
            const on = local[`${role.id}|${c.id}`] ?? reqs.some((q) => q.role_id === role.id && q.cert_type === c.id);
            return (
              <li key={c.id}>
                <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={on} onChange={(e) => toggle(c.id, e.target.checked)} aria-label={`${role.name} needs ${c.name}`} /> {c.name}</label>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
