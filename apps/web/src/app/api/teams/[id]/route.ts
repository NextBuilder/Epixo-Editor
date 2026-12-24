import { fail, guard, json, run } from "@/lib/server";
import { TeamName, teamRole } from "@/lib/teams";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["team", 60, 60] });
  if (g.error) return g.error;
  if ((await teamRole(id, g.user!.id)) !== "owner") return fail("Only an owner can rename the team.", 403);
  const b = TeamName.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("Give the team a name of 2 to 40 characters.");
  await run("UPDATE teams SET name = ? WHERE id = ?", b.data.name, id);
  return json({ ok: true, name: b.data.name });
}

// Every project and part goes back to the person who made it.
export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["team", 60, 60] });
  if (g.error) return g.error;
  if ((await teamRole(id, g.user!.id)) !== "owner") return fail("Only an owner can delete the team.", 403);
  await run("DELETE FROM teams WHERE id = ?", id);
  return json({ ok: true });
}
