"use client";
import { useActionState, useState } from "react";
import type { DealFormState } from "@/app/(plain)/business/actions";
import type { DealInput } from "@/lib/deals/form";

type Opt = { slug: string; name: string };
type Props = {
  action: (prev: DealFormState, form: FormData) => Promise<DealFormState>;
  merchantId: string;
  dealId?: string;
  initial?: DealInput;
  categories: Opt[];
  towns: Opt[];
  photos: { key: string; alt: string; src: string }[];
  liveNotice?: boolean;
};

const dollars = (c: number | undefined) => (c ? (c % 100 ? (c / 100).toFixed(2) : String(c / 100)) : "");

export default function DealForm({ action, merchantId, dealId, initial, categories, towns, photos, liveNotice }: Props) {
  const [state, formAction, pending] = useActionState<DealFormState, FormData>(action, {});
  const [rows, setRows] = useState(Math.max(1, initial?.options.length ?? 1));
  const e = state.errors ?? {};
  const err = (k: string) => (e[k] ? <p className="form-msg err">{e[k]}</p> : null);
  const i = initial;
  return (
    <form action={formAction} className="stack-form" style={{ maxWidth: "44rem" }}>
      <input type="hidden" name="merchantId" value={merchantId} />
      {dealId && <input type="hidden" name="dealId" value={dealId} />}
      {state.message && <p className="notice alert" role="alert"><strong>{state.message}</strong></p>}
      {liveNotice && (
        <p className="notice"><strong>This deal has been on sale.</strong>Your changes go to us for review; the live deal and anything already sold stay as they are until we approve them.</p>
      )}

      <h2>The deal</h2>
      <div><label htmlFor="title">Title</label><input id="title" name="title" defaultValue={i?.title} placeholder="Guided Horseback Riding in Cody, Wyoming" />{err("title")}</div>
      <div><label htmlFor="summary">One-line summary</label><input id="summary" name="summary" defaultValue={i?.summary} />{err("summary")}</div>
      <div><label htmlFor="description">Description</label><textarea id="description" name="description" rows={5} defaultValue={i?.description} />{err("description")}</div>
      <div className="row2">
        <div>
          <label htmlFor="category">Category</label>
          <select id="category" name="category" defaultValue={i?.category ?? ""}>
            <option value="">Choose…</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>{err("category")}
        </div>
        <fieldset>
          <legend>Towns</legend>
          <div className="checks">
            {towns.map((t) => <label key={t.slug} className="check"><input type="checkbox" name="towns" value={t.slug} defaultChecked={i?.towns.includes(t.slug)} /><span>{t.name}</span></label>)}
          </div>{err("towns")}
        </fieldset>
      </div>

      <h2>Options and prices</h2>
      <p className="meta">Regular price must be what you actually charge without the deal. Leave &ldquo;limit&rdquo; blank for no cap.</p>
      {Array.from({ length: rows }, (_, n) => {
        const o = i?.options[n];
        return (
          <fieldset key={n} className="option-row">
            <legend>Option {n + 1}</legend>
            {o?.id && <input type="hidden" name={`option_id_${n}`} value={o.id} />}
            <div className="row-opt">
              <div><label htmlFor={`ol${n}`}>Name</label><input id={`ol${n}`} name={`option_label_${n}`} defaultValue={o?.label} placeholder="2-hour ride" /></div>
              <div><label htmlFor={`or${n}`}>Regular $</label><input id={`or${n}`} name={`option_regular_${n}`} defaultValue={dollars(o?.regularCents)} inputMode="decimal" /></div>
              <div><label htmlFor={`od${n}`}>Deal $</label><input id={`od${n}`} name={`option_deal_${n}`} defaultValue={dollars(o?.dealCents)} inputMode="decimal" /></div>
              <div><label htmlFor={`oc${n}`}>Limit</label><input id={`oc${n}`} name={`option_cap_${n}`} defaultValue={o?.cap ?? ""} inputMode="numeric" /></div>
            </div>
            {err(`option_label_${n}`)}{err(`option_regular_${n}`)}{err(`option_deal_${n}`)}{err(`option_cap_${n}`)}
          </fieldset>
        );
      })}
      {err("options")}
      {rows < 5 && <p><button type="button" className="btn btn-outline" onClick={() => setRows(rows + 1)}>Add another option</button></p>}
      <div style={{ maxWidth: "12rem" }}><label htmlFor="maxPerOrder">Most per order</label><input id="maxPerOrder" name="maxPerOrder" inputMode="numeric" defaultValue={i?.maxPerOrder ?? 10} />{err("maxPerOrder")}</div>

      <h2>Details</h2>
      <div><label htmlFor="included">What&rsquo;s included (one per line)</label><textarea id="included" name="included" rows={3} defaultValue={i?.included.join("\n")} />{err("included")}</div>
      <div><label htmlFor="notIncluded">Not included (one per line)</label><textarea id="notIncluded" name="notIncluded" rows={2} defaultValue={i?.notIncluded.join("\n")} /></div>
      <div className="row2">
        <div><label htmlFor="duration">Duration</label><input id="duration" name="duration" defaultValue={i?.duration ?? ""} /></div>
        <div><label htmlFor="goodFor">Good for</label><input id="goodFor" name="goodFor" defaultValue={i?.goodFor ?? ""} placeholder="Ages 8 and up" /></div>
      </div>
      <div><label htmlFor="practicalInfo">Practical information</label><textarea id="practicalInfo" name="practicalInfo" rows={2} defaultValue={i?.practicalInfo ?? ""} /></div>

      <h2>Terms</h2>
      <div className="row2">
        <div><label htmlFor="saleStart">On sale from</label><input id="saleStart" name="saleStart" type="date" defaultValue={i?.saleStart} />{err("saleStart")}</div>
        <div><label htmlFor="saleEnd">On sale until</label><input id="saleEnd" name="saleEnd" type="date" defaultValue={i?.saleEnd} />{err("saleEnd")}</div>
        <div><label htmlFor="validFrom">Vouchers valid from</label><input id="validFrom" name="validFrom" type="date" defaultValue={i?.validFrom} />{err("validFrom")}</div>
        <div><label htmlFor="validUntil">Vouchers valid until</label><input id="validUntil" name="validUntil" type="date" defaultValue={i?.validUntil} />{err("validUntil")}</div>
      </div>
      <div><label htmlFor="blackout">Blackout dates (optional)</label><input id="blackout" name="blackout" defaultValue={i?.blackout ?? ""} placeholder="July 3–5" /></div>
      <div><label htmlFor="restrictions">Restrictions (one per line)</label><textarea id="restrictions" name="restrictions" rows={3} defaultValue={i?.restrictions.join("\n")} /></div>
      <div><label htmlFor="cancellation">Cancellation and rescheduling</label><textarea id="cancellation" name="cancellation" rows={2} defaultValue={i?.cancellation} />{err("cancellation")}</div>

      <h2>Booking and redemption</h2>
      <label className="check"><input type="checkbox" name="scheduling" value="yes" defaultChecked={i?.scheduling} /><span>Customers must book a time with us before they come.</span></label>
      <div><label htmlFor="schedulingInstructions">How to book</label><textarea id="schedulingInstructions" name="schedulingInstructions" rows={2} defaultValue={i?.schedulingInstructions ?? ""} placeholder="Call (307) 555-0101 with your voucher code." />{err("schedulingInstructions")}</div>
      <div><label htmlFor="redemption">How to use the voucher</label><textarea id="redemption" name="redemption" rows={2} defaultValue={i?.redemption} placeholder="Show your voucher at check-in." />{err("redemption")}</div>

      <h2>Photo</h2>
      <p className="meta">Photo uploads are coming; for now choose one of these public-domain park photos.</p>
      <div className="photo-pick">
        {photos.map((p) => (
          <label key={p.key}>
            <input type="radio" name="photo" value={p.key} defaultChecked={(i?.photo ?? photos[0].key) === p.key} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${p.src}-640.webp`} alt={p.alt} width={160} height={107} />
          </label>
        ))}
      </div>{err("photo")}
      <label className="check"><input type="checkbox" name="rightsConfirmed" value="yes" defaultChecked={i?.rightsConfirmed} /><span>I have the right to use this photo for this deal.</span></label>{err("rightsConfirmed")}

      <p><button className="btn btn-primary" type="submit" disabled={pending}>{pending ? "Saving…" : dealId ? "Save changes" : "Save draft"}</button></p>
    </form>
  );
}
