import SiteHeader from "@/components/site/SiteHeader";

/** Pages that open with a full-bleed photo: the masthead floats over it. */
export default function CoverLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader overlay />
      <main id="main">{children}</main>
    </>
  );
}
