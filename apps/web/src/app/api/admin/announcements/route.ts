import { AnnouncementBody } from "@/lib/announcement";
import { adminGuard, audited, fail, json, newId, now } from "@/lib/server";

export async function POST(req: Request) {
  const g = await adminGuard(req, "announcements");
  if (g.error) return g.error;
  const p = AnnouncementBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(p.error.issues[0]?.path[0] === "link" ? "Links start with / or https://" : "Write a message of 3 to 160 characters.");
  const d = p.data, t = now();
  await audited(g.user, "Posted an announcement", d.body.slice(0, 80), d.link, [["INSERT INTO announcements (id, body, link, link_label, live, ends_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", newId(10), d.body, d.link, d.link_label, d.live ? 1 : 0, d.days ? t + d.days * 86400 : null, t]]);
  return json({ ok: true });
}
