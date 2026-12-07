import { redirect } from "next/navigation";
import DealForm from "@/components/business/DealForm";
import { businessContext } from "@/lib/business/context";
import { dealFormOptions } from "@/lib/business/form-options";
import { saveDeal } from "../../actions";

export default async function NewDeal() {
  const { merchant } = await businessContext("/business/deals/new/");
  if (!merchant) redirect("/business/");
  const opts = await dealFormOptions();
  return (
    <>
      <nav className="breadcrumbs" aria-label="Breadcrumb"><ol><li><a href="/business/">{merchant.name}</a></li><li><span>New deal</span></li></ol></nav>
      <h1>New deal</h1>
      <p className="dek measure">Save a draft any time. When it&rsquo;s ready, submit it and we&rsquo;ll review it, usually within two business days.</p>
      <DealForm action={saveDeal} merchantId={merchant.id} {...opts} />
    </>
  );
}
