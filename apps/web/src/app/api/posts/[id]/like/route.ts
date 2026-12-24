import { fail, first, guard, json, now, run } from "@/lib/server";
import { notify } from "@/lib/notify";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["like", 60, 60] });
  if (g.error) return g.error;
  const post = await first<{ owner_id: string }>("SELECT owner_id FROM posts WHERE id = ? AND hidden = 0", id);
  if (!post) return fail("Not found", 404);
  const added = (await run("INSERT OR IGNORE INTO likes (post_id, user_id, created_at) VALUES (?, ?, ?)", id, g.user!.id, now())).meta.changes > 0;
  if (!added) await run("DELETE FROM likes WHERE post_id = ? AND user_id = ?", id, g.user!.id);
  const row = await first<{ likes: number }>("UPDATE posts SET likes = (SELECT COUNT(*) FROM likes WHERE post_id = ?1) WHERE id = ?1 RETURNING likes", id);
  if (added) await notify(post.owner_id, g.user!.id, "like", id);
  return json({ liked: added, likes: row?.likes ?? 0 });
}
