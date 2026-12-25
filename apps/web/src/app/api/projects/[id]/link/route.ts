import { fail, guard, json, newId, run } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };

// Makes a private link to a project. An older link stops working.
export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["share", 60, 60] });
  if (g.error) return g.error;
  const link = newId(24), r = await run("UPDATE projects SET link = ? WHERE id = ? AND owner_id = ?", link, id, g.user!.id);
  return r.meta.changes ? json({ link }) : fail("Only the person who made this project can share it by link.", 403);
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["share", 60, 60] });
  if (g.error) return g.error;
  await run("UPDATE projects SET link = NULL WHERE id = ? AND owner_id = ?", id, g.user!.id);
  return json({ ok: true });
}
