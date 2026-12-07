import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/checkout/", "/orders/", "/v/", "/account/", "/business/", "/admin/", "/go/", "/sign-in/", "/auth/", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
