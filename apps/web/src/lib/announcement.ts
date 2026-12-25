import { z } from "zod";

// A link goes to a page on this site or to an https address, never to anything that could run.
export const AnnouncementBody = z.object({
  body: z.string().trim().min(3).max(160),
  link: z.string().trim().max(200).refine(s => !s || /^\/(?![/\\])/.test(s) || /^https:\/\/[^\s"'<>\\]+$/.test(s)).default(""),
  link_label: z.string().trim().max(30).default(""),
  live: z.boolean().default(true),
  days: z.number().int().min(0).max(365).default(0),
}).strict();
