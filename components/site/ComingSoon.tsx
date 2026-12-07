import type { Park } from "@/lib/catalog/types";

/** For a park or town with no live deals yet: point to what exists, and to the sister sites. */
export default function ComingSoon({ name, launchParks }: { name: string; launchParks: Park[] }) {
  return (
    <section className="wrap section">
      <div className="split">
        <div className="measure">
          <h2>Deals near {name} are coming</h2>
          <p>
            We&rsquo;re starting with Yellowstone and Grand Teton and adding parks as local businesses join.
            Run a business near {name}? <a href="/for-businesses/">List your deals for free</a>.
          </p>
          <p>
            Planning a trip? Read the park guides on <a href="https://www.nationalparkblogs.com/">NationalParkBlogs.com</a>,
            or find a summer camp on <a href="https://www.nationalparksummercamp.com/">NationalParkSummerCamp.com</a>.
          </p>
        </div>
        <ul className="towns-strip">
          {launchParks.map((p) => (
            <li key={p.slug}>
              <a href={`/parks/${p.slug}/`}>
                <strong>{p.name}</strong>
                <span className="meta">{p.dealCount} deals now</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
