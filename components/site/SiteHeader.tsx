import NavLinks from "./NavLinks";
import Wordmark from "./Wordmark";

/** Masthead shared with the sister sites. `overlay` floats it over a full-bleed cover photo. */
export default function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  return (
    <header className={overlay ? "masthead overlay" : "masthead"}>
      <div className="wrap bar">
        <a className="brand" href="/"><Wordmark /></a>
        <nav aria-label="Main">
          <NavLinks />
        </nav>
      </div>
    </header>
  );
}
