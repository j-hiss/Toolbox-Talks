// Demo sign-in for the preview. It starts already signed in as a demo user, so the sign-in screen is skipped.
// After "Sign out", any email works and the code is always 123456 (shown in the preview banner).
import { db, save, tick } from "./store";

export const DEMO_CODE = "123456";

type Listener = (event: string, session: { user: { id: string; email: string } } | null) => void;
const listeners = new Set<Listener>();
const emit = (event: string) => listeners.forEach((l) => l(event, db().session));

const DEMO_USER = { id: "demo-user", email: "demo@toolboxtalks.app" };
let skippedOnce = false;
/** The demo user for an email: the preview's own demo account keeps its id, so its company is still there after signing back in. */
const userFor = (email: string) => (email.toLowerCase() === DEMO_USER.email ? DEMO_USER : { id: `demo-${email.toLowerCase()}`, email });
/** First load of the preview: sign in automatically. */
function autoSession() {
  if (!db().session && !skippedOnce) {
    db().session = { user: DEMO_USER };
    save();
  }
  skippedOnce = true;
  return db().session;
}

const fakeClient = {
  auth: {
    async getSession() {
      return { data: { session: autoSession() }, error: null };
    },
    onAuthStateChange(cb: Listener) {
      listeners.add(cb);
      return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
    },
    async signInWithOtp() {
      await tick();
      return { data: {}, error: null };
    },
    async verifyOtp({ email, token }: { email: string; token: string }) {
      await tick();
      if (token !== DEMO_CODE) return { data: {}, error: { message: "Invalid code" } };
      const existing = db().session?.user.email === email ? db().session : null;
      db().session = existing ?? { user: userFor(email) };
      save();
      emit("SIGNED_IN");
      return { data: { session: db().session }, error: null };
    },
    // Password sign-in: the demo keeps one password per email, set from Home → Password.
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      await tick();
      const pw = (db() as { passwords?: Record<string, string> }).passwords?.[email.toLowerCase()];
      if (!pw || pw !== password) return { data: {}, error: { message: "Invalid login credentials" } };
      db().session = { user: userFor(email) };
      save();
      emit("SIGNED_IN");
      return { data: { session: db().session }, error: null };
    },
    async updateUser({ password }: { password?: string }) {
      await tick();
      const email = db().session?.user.email;
      if (!email) return { data: {}, error: { message: "Not signed in" } };
      if (password) {
        const d = db() as { passwords?: Record<string, string> };
        d.passwords = { ...(d.passwords ?? {}), [email.toLowerCase()]: password };
        save();
      }
      return { data: { user: db().session?.user }, error: null };
    },
    async signOut() {
      db().session = null;
      save();
      emit("SIGNED_OUT");
      return { error: null };
    },
  },
};

// Same export shape as src/lib/supabase.ts. The cast is deliberate: the preview only implements what the screens use.
export function supabase() {
  return fakeClient as unknown as ReturnType<typeof import("@supabase/supabase-js").createClient>;
}
