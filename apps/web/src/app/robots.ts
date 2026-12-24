import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/api/media/"], disallow: ["/api/", "/dashboard", "/settings", "/notifications", "/saved", "/login"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
