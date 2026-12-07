"use client";
import { useActionState } from "react";
import { submitApplication, type ApplyState } from "./actions";

type Opt = { slug: string; name: string };

function Field({ id, label, error, children, hint }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <p className="meta" style={{ marginTop: "0.3rem" }}>{hint}</p>}
      {error && <p className="form-msg err" id={`${id}-err`} style={{ marginTop: "0.3rem" }}>{error}</p>}
    </div>
  );
}

export default function ApplyForm({ towns, categories, formKey }: { towns: Opt[]; categories: Opt[]; formKey: string }) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(submitApplication, { status: "idle" });
  if (state.status === "done") {
    return (
      <div className="notice" role="status">
        <strong>Application received</strong>
        We&rsquo;ve emailed you a confirmation. We review every business within a few business days. Meanwhile you can{" "}
        <a href="/sign-in/?next=/business/">sign in with the same email</a> to connect payouts and draft your first deal.
      </div>
    );
  }
  const e = state.errors ?? {};
  const v = state.values ?? {};
  const val = (k: string) => (typeof v[k] === "string" ? (v[k] as string) : "");
  const cats = Array.isArray(v.categories) ? v.categories : [];
  return (
    <form action={action} className="apply" noValidate>
      <input type="hidden" name="key" value={formKey} />
      {Object.keys(e).length > 0 && <p className="notice alert" role="alert"><strong>Please check the highlighted fields.</strong></p>}

      <h2>Your business</h2>
      <Field id="businessName" label="Business name" error={e.businessName}><input id="businessName" name="businessName" defaultValue={val("businessName")} required autoComplete="organization" /></Field>
      <Field id="description" label="What you offer" error={e.description} hint="A few sentences travelers would read. 20 to 1,000 characters.">
        <textarea id="description" name="description" rows={4} defaultValue={val("description")} required />
      </Field>
      <fieldset>
        <legend>Categories</legend>
        <div className="checks">
          {categories.map((c) => (
            <label className="check" key={c.slug}><input type="checkbox" name="categories" value={c.slug} defaultChecked={cats.includes(c.slug)} /><span>{c.name}</span></label>
          ))}
        </div>
        {e.categories && <p className="form-msg err">{e.categories}</p>}
      </fieldset>
      <Field id="website" label="Website (optional)" error={e.website}><input id="website" name="website" defaultValue={val("website")} inputMode="url" /></Field>

      <h2>Where you are</h2>
      <Field id="town" label="Gateway town" error={e.town}>
        <select id="town" name="town" defaultValue={val("town")} required>
          <option value="">Choose a town</option>
          {towns.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
        </select>
      </Field>
      <Field id="address1" label="Street address" error={e.address1}><input id="address1" name="address1" defaultValue={val("address1")} autoComplete="address-line1" required /></Field>
      <div className="row3">
        <Field id="city" label="City" error={e.city}><input id="city" name="city" defaultValue={val("city")} autoComplete="address-level2" required /></Field>
        <Field id="state" label="State" error={e.state}><input id="state" name="state" defaultValue={val("state")} maxLength={2} autoComplete="address-level1" required /></Field>
        <Field id="postal" label="ZIP" error={e.postal}><input id="postal" name="postal" defaultValue={val("postal")} inputMode="numeric" autoComplete="postal-code" required /></Field>
      </div>

      <h2>Contact</h2>
      <Field id="contactName" label="Your name" error={e.contactName}><input id="contactName" name="contactName" defaultValue={val("contactName")} autoComplete="name" required /></Field>
      <div className="row2">
        <Field id="email" label="Email" error={e.email} hint="You'll sign in with this address."><input id="email" name="email" type="email" defaultValue={val("email")} autoComplete="email" required /></Field>
        <Field id="phone" label="Phone" error={e.phone}><input id="phone" name="phone" type="tel" defaultValue={val("phone")} autoComplete="tel" required /></Field>
      </div>

      <h2>Inside the parks</h2>
      <label className="check"><input type="checkbox" name="guidedInPark" value="yes" defaultChecked={v.guidedInPark === "true"} /><span>We guide or operate activities inside a national park.</span></label>
      <Field id="cuaNumber" label="NPS Commercial Use Authorization or concession number" error={e.cuaNumber} hint="Required if you operate inside a park.">
        <input id="cuaNumber" name="cuaNumber" defaultValue={val("cuaNumber")} />
      </Field>

      <label className="check" style={{ marginTop: "1.5rem" }}>
        <input type="checkbox" name="agree" value="yes" />
        <span>I agree to the merchant terms: free to list, 15% commission on redeemed vouchers, card processing fees deducted from payouts, weekly payouts. I can stop at any time with 14 days&rsquo; notice.</span>
      </label>
      {e.agree && <p className="form-msg err">{e.agree}</p>}

      <p style={{ marginTop: "1.5rem" }}><button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Sending…" : "Send application"}</button></p>
    </form>
  );
}
