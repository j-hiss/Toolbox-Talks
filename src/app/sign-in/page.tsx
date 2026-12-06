"use client";

// Sign in by emailed 6-digit code, or by email and password once someone has set one (Home → Password; rules:
// src/core/password.ts). No links to tap, so both work the same in a browser, inside the iPhone/Android apps and inside
// a company's own system (src/components/EmbedGuard.tsx). New accounts always start with a code, so every email is
// proven before a password can be set. Crew members never sign in; they sign on the presenter's phone.
import { BRAND } from "@/content/brand";
import { Wordmark } from "@/components/Logo";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { useSession } from "@/lib/session";
import { NotConfigured } from "@/components/Guard";
import { Button, Eyebrow, Field, Notice, Shell, Title, inputClass } from "@/components/ui";
import { PASSWORD_SIGNIN_FAILED, passwordProblem } from "@/core/password";

const MODE_KEY = "tt-signin-mode";
const noChanges = () => () => {};
const savedMode = (): "code" | "password" => { try { return localStorage.getItem(MODE_KEY) === "password" ? "password" : "code"; } catch { return "code"; } };

export default function SignIn() {
  const s = useSession();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code" | "new">("email");
  // The last way this browser signed in (a convenience only; the static page starts on "code" until the browser says).
  const remembered = useSyncExternalStore(noChanges, savedMode, () => "code" as const);
  // "reset": forgot password: email code, then a new password, without leaving this page (no links to tap).
  const [chosen, setChosen] = useState<"code" | "password" | "reset" | null>(null);
  const mode = chosen ?? remembered;
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // A reset signs in at the code step; stay here until the new password is saved.
    if (s.status === "signed-in" && mode !== "reset") router.replace("/");
  }, [s.status, router, mode]);
  const setMode = (m: "code" | "password" | "reset") => {
    setChosen(m); setStep("email"); setCode(""); setPassword(""); setAgain(""); setError(null);
    if (m !== "reset") try { localStorage.setItem(MODE_KEY, m); } catch { /* private window: fine */ }
  };

  if (s.status === "not-configured") return <NotConfigured message={s.error} />;

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const addr = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(addr)) return setError("Enter a full email address, like name@company.com.");
    setBusy(true);
    // A reset never makes a new account, and never says whether the email has one (the next screen reads the same).
    const { error } = await supabase().auth.signInWithOtp({ email: addr, options: { shouldCreateUser: mode !== "reset" } });
    setBusy(false);
    if (error && mode !== "reset") return setError(`Couldn't send the code: ${error.message}`);
    if (error && /rate|too many|seconds/i.test(error.message)) return setError("Too many codes asked for. Wait a minute and try again.");
    setStep("code");
  };

  const saveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(password, again, email);
    if (problem) return setError(problem);
    setBusy(true);
    const { error } = await supabase().auth.updateUser({ password });
    setBusy(false);
    if (error) return setError(`Couldn't save the password: ${error.message}`);
    setMode("password"); // remembered for next time; the effect above now moves on to Home
  };

  const passwordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const addr = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(addr)) return setError("Enter a full email address, like name@company.com.");
    if (!password) return setError("Enter your password.");
    setBusy(true);
    const { error } = await supabase().auth.signInWithPassword({ email: addr, password });
    setBusy(false);
    if (error) return setError(/rate|too many/i.test(error.message) ? "Too many tries. Wait a minute, or sign in with an email code." : PASSWORD_SIGNIN_FAILED);
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const token = code.replace(/\D/g, "");
    if (token.length !== 6) return setError("The code is 6 digits.");
    setBusy(true);
    const { error } = await supabase().auth.verifyOtp({ email: email.trim(), token, type: "email" });
    setBusy(false);
    if (error) return setError("That code didn't work. Check the latest email, or send a new code.");
    if (mode === "reset") { setStep("new"); return; }
    // The session listener loads the user's companies and the effect above moves on.
  };

  return (
    <Shell tabs={false}>
      <div className="mb-8 flex flex-col items-start gap-3"><Wordmark height={56} /><p className="text-muted">{BRAND.tagline}</p></div>
      <Eyebrow>Sign in</Eyebrow>
      <Title>{mode === "password" ? "Sign in with your password"
        : mode === "reset" ? (step === "new" ? "Pick a new password" : step === "code" ? "Enter your code" : "Reset your password")
        : step === "email" ? "Get a sign-in code" : "Enter your code"}</Title>

      {/* Each form has its own key: without it React reuses the button under the tap as the next form's submit
          button, and switching forms submits the new one at once (an "Enter your password" error out of nowhere). */}
      {mode === "password" ? (
        <form key="password" onSubmit={passwordSignIn} className="mt-5 flex flex-col gap-4" noValidate>
          <Field label="Work email" id="email">
            <input id="email" type="email" inputMode="email" autoComplete="username" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Password" id="password">
            <input id="password" type="password" autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <button type="button" className="-mt-2 self-end text-sm font-semibold text-brand-text underline underline-offset-4"
            onClick={() => { const keep = email; setMode("reset"); setEmail(keep); }}>Forgot password?</button>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setMode("code")}>No password yet? Get an email code</Button>
        </form>
      ) : mode === "reset" && step === "new" ? (
        <form key="new-password" onSubmit={saveNewPassword} className="mt-5 flex flex-col gap-4" noValidate>
          <p className="text-muted">You&apos;re signed in as <b className="text-fg">{email.trim()}</b>. Pick the password you&apos;ll use from now on.</p>
          <input type="email" autoComplete="username" value={email.trim()} readOnly hidden />
          <Field label="New password" id="new-password" hint="At least 10 characters. A short phrase works well.">
            <input id="new-password" type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Type it again" id="new-password-again">
            <input id="new-password-again" type="password" autoComplete="new-password" className={inputClass} value={again} onChange={(e) => setAgain(e.target.value)} />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save and sign in"}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => router.replace("/")}>Skip for now</Button>
        </form>
      ) : step === "email" ? (
        <form key="send-code" onSubmit={sendCode} className="mt-5 flex flex-col gap-4" noValidate>
          <p className="text-muted">{mode === "reset"
            ? "We'll email you a 6-digit code. Type it here, then pick a new password."
            : <>For owners, safety managers and anyone who gives talks. Team members don&apos;t need an account.</>}</p>
          <Field label="Work email" id="email">
            <input id="email" type="email" inputMode="email" autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setMode("password")}>{mode === "reset" ? "Back to password sign-in" : "Sign in with a password instead"}</Button>
        </form>
      ) : (
        <form key="verify" onSubmit={verify} className="mt-5 flex flex-col gap-4" noValidate>
          <p className="text-muted">{mode === "reset"
            ? <>If <b className="text-fg">{email.trim()}</b> has an account, we sent it a 6-digit code.</>
            : <>We sent a 6-digit code to <b className="text-fg">{email.trim()}</b>.</>}</p>
          <Field label="Code" id="code">
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className={`${inputClass} font-display text-3xl tracking-[0.3em] tracking-tight`}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" disabled={busy}>{busy ? "Checking…" : mode === "reset" ? "Next" : "Sign in"}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => { setStep("email"); setCode(""); setError(null); }}>
            Use a different email or send a new code
          </Button>
        </form>
      )}
    </Shell>
  );
}
