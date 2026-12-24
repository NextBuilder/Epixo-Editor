import { fail, first, guard, json, run } from "@/lib/server";
import { teamRole } from "@/lib/teams";

type Ctx = { params: Promise<{ id: string }> };
type Part = { json: string; owner_id: string; team_id: string | null };

const find = (id: string) => first<Part>("SELECT json, owner_id, team_id FROM parts WHERE id = ?", id);

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  const p = await find(id);
  const allowed = p && (p.owner_id === g.user!.id || (p.team_id && (await teamRole(p.team_id, g.user!.id))));
  if (!allowed) return fail("That part is no longer in the library.", 404);
  return new Response(p.json, { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["part", 60, 60] });
  if (g.error) return g.error;
  const p = await find(id);
  const allowed = p && (p.owner_id === g.user!.id || (p.team_id && (await teamRole(p.team_id, g.user!.id)) === "owner"));
  if (!allowed) return fail("Only the person who added it, or a team owner, can delete it.", 403);
  await run("DELETE FROM parts WHERE id = ?", id);
  return json({ ok: true });
}
