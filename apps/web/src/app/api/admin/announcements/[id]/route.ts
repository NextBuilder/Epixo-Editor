import { z } from "zod";
import { adminGuard, audited, fail, first, json } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };
const find = async (ctx: Ctx) => first<{ id: string; body: string }>("SELECT id, body FROM announcements WHERE id = ?", (await ctx.params).id);

export async function PATCH(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "announcements");
  if (g.error) return g.error;
  const a = await find(ctx), p = z.object({ live: z.boolean() }).strict().safeParse(await req.json().catch(() => null));
  if (!a) return fail("Not found", 404);
  if (!p.success) return fail("Nothing to change.");
  await audited(g.user, p.data.live ? "Showed an announcement" : "Paused an announcement", a.body.slice(0, 80), "", [["UPDATE announcements SET live = ? WHERE id = ?", p.data.live ? 1 : 0, a.id]]);
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "announcements");
  if (g.error) return g.error;
  const a = await find(ctx);
  if (!a) return fail("Not found", 404);
  await audited(g.user, "Removed an announcement", a.body.slice(0, 80), "", [["DELETE FROM announcements WHERE id = ?", a.id]]);
  return json({ ok: true });
}
