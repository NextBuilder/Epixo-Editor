import { fail, first, guard, json, run } from "@/lib/server";
import { canEdit, projectAccess } from "@/lib/teams";

type Ctx = { params: Promise<{ id: string; version: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const { id, version } = await ctx.params;
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  const row = canEdit((await projectAccess(id, g.user!.id))?.role ?? null) ? await first<{ json: string }>("SELECT json FROM versions WHERE id = ? AND project_id = ?", version, id) : null;
  return row ? new Response(row.json, { headers: { "content-type": "application/json", "cache-control": "no-store" } }) : fail("Version not found", 404);
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { id, version } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["version", 20, 60] });
  if (g.error) return g.error;
  if (!canEdit((await projectAccess(id, g.user!.id))?.role ?? null)) return fail("Version not found", 404);
  const r = await run("DELETE FROM versions WHERE id = ? AND project_id = ?", version, id);
  return r.meta.changes ? json({ ok: true }) : fail("Version not found", 404);
}
