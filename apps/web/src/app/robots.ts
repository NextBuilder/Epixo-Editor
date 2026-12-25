import type { MetadataRoute } from "next";
import { COPY_BOTS } from "@/lib/edge";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: ["/", "/api/media/"], disallow: ["/api/", "/admin", "/dashboard", "/settings", "/notifications", "/saved", "/teams", "/s/", "/login"] },
      { userAgent: [...COPY_BOTS, "Google-Extended", "Applebot-Extended"], disallow: "/" },
    ],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
