import { fail, first, guard, json, now, run } from "@/lib/server";
import { notify } from "@/lib/notify";

export async function POST(req: Request, ctx: { params: Promise<{ handle: string }> }) {
  const { handle } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["follow", 60, 60] });
  if (g.error) return g.error;
  const target = await first<{ id: string }>("SELECT id FROM users WHERE handle = ?", handle.toLowerCase());
  if (!target) return fail("Maker not found", 404);
  if (target.id === g.user!.id) return fail("You cannot follow yourself.");
  const added = (await run("INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, ?)", g.user!.id, target.id, now())).meta.changes > 0;
  if (added) await notify(target.id, g.user!.id, "follow");
  else await run("DELETE FROM follows WHERE follower_id = ? AND followee_id = ?", g.user!.id, target.id);
  const c = await first<{ n: number }>("SELECT COUNT(*) AS n FROM follows WHERE followee_id = ?", target.id);
  return json({ following: added, followers: c?.n ?? 0 });
}
