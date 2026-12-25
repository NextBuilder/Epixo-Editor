import type { MetadataRoute } from "next";
import { BOARDS } from "@/lib/data";
import { SITE } from "@/lib/site";
import { DOCS } from "@/lib/docs";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/editor/", "/community", "/makers", "/templates", "/boards", "/library", "/connect", "/docs", "/pricing", "/privacy", "/terms"];
  return [...pages, ...DOCS.map(d => `/docs/${d.slug}`), ...BOARDS.map(b => `/boards/${encodeURIComponent(b.id)}`)].map(p => ({ url: SITE + p }));
}
