import type { Metadata } from "next";

export const metadata: Metadata = { title: "My vouchers", robots: { index: false, follow: false } };

export default function Account() {
  return (
    <div className="wrap listing-head">
      <div className="prose">
        <h1>My vouchers</h1>
        <p className="dek">Once checkout opens, you&rsquo;ll sign in here with your email to see and print your vouchers. No password needed.</p>
        <p><a className="btn btn-primary" href="/deals/">Browse deals</a></p>
      </div>
    </div>
  );
}
