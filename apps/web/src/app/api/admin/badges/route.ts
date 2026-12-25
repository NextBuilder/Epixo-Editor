import { BadgeBody } from "@/lib/badges";
import { adminGuard, audited, fail, first, json, newId, now } from "@/lib/server";

export async function POST(req: Request) {
  const g = await adminGuard(req, "badges");
  if (g.error) return g.error;
  const p = BadgeBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Give the badge a name of 2 to 30 characters.");
  if (((await first<{ n: number }>("SELECT COUNT(*) AS n FROM badges"))?.n ?? 0) >= 40) return fail("There is room for 40 badges. Remove one first.");
  const b = p.data, id = newId(10);
  await audited(g.user, "Created a badge", b.name, "", [["INSERT INTO badges (id, name, icon, color, note, created_at) VALUES (?, ?, ?, ?, ?, ?)", id, b.name, b.icon, b.color, b.note, now()]]);
  return json({ ok: true, id });
}
