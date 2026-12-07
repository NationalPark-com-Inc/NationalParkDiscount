import type { Metadata } from "next";
import { safeNext } from "@/lib/auth/current";
import SignInForm from "./SignInForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function SignIn({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(typeof sp.next === "string" ? sp.next : null);
  const failed = sp.error === "link";
  return (
    <div className="wrap listing-head">
      <div className="prose">
        <h1>Sign in</h1>
        <p className="dek">For businesses and our team. We&rsquo;ll email you a link; there&rsquo;s no password.</p>
        {failed && <p className="notice alert" role="alert"><strong>That link didn&rsquo;t work.</strong>It may have expired or been used already. Ask for a new one.</p>}
        <SignInForm next={next} />
        <p className="meta" style={{ marginTop: "2rem" }}>New business? <a href="/for-businesses/apply/">Apply to list your deals</a>.</p>
      </div>
    </div>
  );
}
