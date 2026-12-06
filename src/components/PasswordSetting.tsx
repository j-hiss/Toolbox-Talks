"use client";

// "Set or change password": next to "Signed in as" on every signed-in home (company, employee, trainer, partner), and
// in the side menu on a big screen (every page, including inside a company's own system). Signing in with a password is optional: the emailed code always works, and is how someone who forgot
// their password gets back in. Rules: src/core/password.ts.
import { useState } from "react";
import { createPortal } from "react-dom";
import { passwordProblem } from "@/core/password";
import { supabase } from "@/lib/supabase";
import { Button, Field, Notice, Sheet, inputClass } from "./ui";
import { toast } from "./toast";

export function PasswordSetting({ email, compact = false }: { email?: string | null; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => { setOpen(false); setPw(""); setAgain(""); setError(null); };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(pw, again, email);
    if (problem) return setError(problem);
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setError(/reauth|recent/i.test(error.message)
      ? "For safety, sign out and back in with an email code, then set the password right away."
      : `Couldn't save the password: ${error.message}`);
    close();
    toast("Password saved. Next time you can sign in with your email and password.");
  };

  return (
    <>
      {compact
        ? <button type="button" className="font-semibold text-fg underline-offset-4 hover:underline" onClick={() => setOpen(true)}>Change password</button>
        : <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>Set or change password</Button>}
      {/* Portaled: the side menu is a blurred, fixed panel, which would otherwise trap the sheet inside its 16rem. */}
      {open && createPortal(<Sheet title="Set or change your password" open={open} onClose={close}>
        <form onSubmit={save} className="flex flex-col gap-4" noValidate>
          <p className="text-sm text-muted">Then you can sign in with {email ? <b className="text-fg">{email}</b> : "your email"} and this
            password. The emailed code still works too, and it&apos;s how you get back in if you forget it. Setting it again
            replaces the old one.</p>
          {/* A hidden username field lets the browser's password manager save the pair. */}
          <input type="email" autoComplete="username" value={email ?? ""} readOnly hidden />
          <Field label="New password" id="new-password" hint="At least 10 characters. A short phrase works well.">
            <input id="new-password" type="password" autoComplete="new-password" className={inputClass} value={pw} onChange={(e) => setPw(e.target.value)} />
          </Field>
          <Field label="Type it again" id="new-password-again">
            <input id="new-password-again" type="password" autoComplete="new-password" className={inputClass} value={again} onChange={(e) => setAgain(e.target.value)} />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save password"}</Button>
        </form>
      </Sheet>, document.body)}
    </>
  );
}
