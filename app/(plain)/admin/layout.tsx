import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireActor } from "@/lib/auth/current";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor("/admin/");
  if (!actor.isAdmin) notFound();
  return (
    <div className="wrap listing-head">
      <nav className="breadcrumbs" aria-label="Admin">
        <ol><li><a href="/admin/">Admin</a></li><li><span>{actor.email}</span></li></ol>
      </nav>
      {children}
    </div>
  );
}
