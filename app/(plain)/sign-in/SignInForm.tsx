"use client";
import { useActionState } from "react";
import { sendSignInLink, type SignInState } from "./actions";

export default function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(sendSignInLink, { status: "idle" });
  if (state.status === "sent") {
    return (
      <div className="notice" role="status">
        <strong>Check your email</strong>
        We sent you a sign-in link. It works once and expires in an hour.
      </div>
    );
  }
  return (
    <form action={action} style={{ display: "grid", gap: "1rem", maxWidth: "26rem" }}>
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div><button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Sending…" : "Email me a sign-in link"}</button></div>
      {state.status === "error" && <p className="form-msg err" role="alert">{state.message}</p>}
    </form>
  );
}
