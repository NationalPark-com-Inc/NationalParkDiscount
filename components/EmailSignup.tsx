"use client";
import { useActionState } from "react";
import { signupAction, type SignupState } from "@/app/actions/signup";

type Place = { slug: string; name: string };

const MESSAGES = {
  ok: ["ok", "You're on the list. We'll email when new deals open there."],
  invalid: ["err", "Please check the email address."],
  "no-consent": ["err", "Tick the box to say we may email you."],
} as const;

export default function EmailSignup({ parks, towns }: { parks: Place[]; towns: Place[] }) {
  const [state, action, pending] = useActionState<SignupState, FormData>(signupAction, { result: null });
  const msg = state.result ? MESSAGES[state.result] : null;
  return (
    <section className="signup" aria-labelledby="signup-title">
      <div>
        <h2 id="signup-title">New deals for your trip</h2>
        <p>Pick where you&rsquo;re going and we&rsquo;ll email when businesses there add deals. No other mail, and you can unsubscribe any time.</p>
      </div>
      <form action={action}>
        <div className="row">
          <div>
            <label htmlFor="su-email">Email</label>
            <input id="su-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div>
            <label htmlFor="su-dest">Where</label>
            <select id="su-dest" name="destination" defaultValue="">
              <option value="">Anywhere we cover</option>
              <optgroup label="Parks">{parks.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</optgroup>
              <optgroup label="Towns">{towns.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</optgroup>
            </select>
          </div>
        </div>
        <label className="check">
          <input type="checkbox" name="consent" value="yes" required />
          <span>Email me about new deals for this destination. I can unsubscribe any time.</span>
        </label>
        <div>
          <button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Signing up…" : "Sign up"}</button>
        </div>
        {msg && <p className={`form-msg ${msg[0]}`} role="status">{msg[1]}</p>}
      </form>
    </section>
  );
}
