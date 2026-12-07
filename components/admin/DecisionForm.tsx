"use client";
import { useActionState } from "react";

type State = { error?: string; ok?: string };
type Choice = { value: string; label: string; needsReason?: boolean; danger?: boolean };

/** Approve / reject / suspend buttons with an optional reason, posting to a server action. */
export default function DecisionForm({ action, id, choices, reasonLabel = "Reason (sent to the business)" }: {
  action: (prev: State, form: FormData) => Promise<State>; id: string; choices: Choice[]; reasonLabel?: string;
}) {
  const [state, formAction, pending] = useActionState<State, FormData>(action, {});
  const needsReason = choices.some((c) => c.needsReason);
  return (
    <form action={formAction} className="stack-form" style={{ maxWidth: "32rem" }}>
      <input type="hidden" name="id" value={id} />
      {needsReason && (
        <div>
          <label htmlFor="reason">{reasonLabel}</label>
          <textarea id="reason" name="reason" rows={3} />
        </div>
      )}
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        {choices.map((c) => (
          <button key={c.value} className={c.danger ? "btn btn-outline" : "btn btn-primary"} type="submit" name="decision" value={c.value} disabled={pending}>
            {c.label}
          </button>
        ))}
      </div>
      {state.error && <p className="form-msg err" role="alert">{state.error}</p>}
      {state.ok && <p className="form-msg ok" role="status">{state.ok}</p>}
    </form>
  );
}
