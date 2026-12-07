export default function DraftPolicy({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="wrap listing-head">
      <div className="prose">
        <p className="notice alert"><strong>Draft — not yet in effect.</strong> This page is being reviewed and will be published before checkout opens.</p>
        <h1 style={{ marginTop: "1.5rem" }}>{title}</h1>
        {children}
      </div>
    </div>
  );
}
