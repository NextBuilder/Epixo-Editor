import { BadgeBody } from "@/lib/badges";
import { adminGuard, audited, fail, first, json } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };
const find = async (ctx: Ctx) => first<{ id: string; name: string }>("SELECT id, name FROM badges WHERE id = ?", (await ctx.params).id);

export async function PATCH(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "badges");
  if (g.error) return g.error;
  const was = await find(ctx), p = BadgeBody.safeParse(await req.json().catch(() => null));
  if (!was) return fail("Not found", 404);
  if (!p.success) return fail("Give the badge a name of 2 to 30 characters.");
  const b = p.data;
  await audited(g.user, "Edited a badge", b.name, was.name === b.name ? "" : `was ${was.name}`, [["UPDATE badges SET name = ?, icon = ?, color = ?, note = ? WHERE id = ?", b.name, b.icon, b.color, b.note, was.id]]);
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "badges");
  if (g.error) return g.error;
  const was = await find(ctx);
  if (!was) return fail("Not found", 404);
  await audited(g.user, "Removed a badge", was.name, "", [["DELETE FROM user_badges WHERE badge_id = ?", was.id], ["DELETE FROM badges WHERE id = ?", was.id]]);
  return json({ ok: true });
}
