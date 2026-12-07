import SiteHeader from "@/components/site/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap listing-head">
        <div className="prose">
          <h1>That page isn&rsquo;t here</h1>
          <p className="dek">It may have moved, or the deal may have been taken down.</p>
          <p><a className="btn btn-primary" href="/deals/">See deals on sale</a> <a className="btn btn-outline" href="/parks/">Browse parks</a></p>
        </div>
      </main>
    </>
  );
}
