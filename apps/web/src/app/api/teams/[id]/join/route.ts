import { fail, guard, json, now, run } from "@/lib/server";

// Accepts an invitation.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["team", 60, 60] });
  if (g.error) return g.error;
  const r = await run("UPDATE team_members SET joined_at = ? WHERE team_id = ? AND user_id = ? AND joined_at IS NULL", now(), id, g.user!.id);
  return r.meta.changes ? json({ ok: true }) : fail("That invitation is no longer there.", 404);
}
