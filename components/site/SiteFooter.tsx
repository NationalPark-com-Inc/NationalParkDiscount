import Wordmark from "./Wordmark";

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="wrap foot">
        <div>
          <p className="brand foot-brand"><Wordmark /></p>
          <p className="foot-note">
            Prepaid deals from local businesses in and around America&rsquo;s national parks, starting with Yellowstone and Grand Teton.
          </p>
          <div className="foot-family foot-small">
            <p>
              Plan the trip: <a href="https://www.nationalparkblogs.com/">NationalPark<em>Blogs</em>.com</a>
              <br />
              Camps for the kids: <a href="https://www.nationalparksummercamp.com/">NationalPark<em>SummerCamp</em>.com</a>
            </p>
          </div>
        </div>
        <div className="foot-small">
          <p>
            You buy deals from us and redeem them with the business. We earn a commission from the business on each sale, at no extra cost to you.{" "}
            <a href="/how-it-works/">How it works</a>.
          </p>
          <p>Not affiliated with or endorsed by the National Park Service. Park entrance fees are not included in any deal unless the deal says so.</p>
          <ul className="foot-links">
            <li><a href="/help/">Help</a></li>
            <li><a href="/for-businesses/">For businesses</a></li>
            <li><a href="/terms/">Terms</a></li>
            <li><a href="/privacy/">Privacy</a></li>
          </ul>
          <p>© {new Date().getFullYear()} NationalParkDiscounts.com</p>
        </div>
      </div>
    </footer>
  );
}
