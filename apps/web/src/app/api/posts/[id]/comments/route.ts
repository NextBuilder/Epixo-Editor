import { z } from "zod";
import { all, badgeOf, badgeSql, fail, first, guard, json, newId, now, run } from "@/lib/server";
import { notify } from "@/lib/notify";

const Body = z.object({ body: z.string().trim().min(2).max(1000) });

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const rows = await all(
    `SELECT c.id, c.body, c.created_at, u.handle, u.name, u.avatar, ${await badgeSql()}, u.id AS user_id FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? AND c.hidden = 0 AND u.suspended_at IS NULL ORDER BY c.created_at ASC LIMIT 300`,
    id,
  );
  return json({ comments: rows });
}

export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, feature: "comments", rate: ["comment", 10, 60], daily: 150 });
  if (g.error) return g.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Comments are 2 to 1,000 characters.");
  const { body } = p.data;
  const post = await first<{ owner_id: string }>("SELECT owner_id FROM posts WHERE id = ? AND hidden = 0", id);
  if (!post) return fail("Not found", 404);
  const cid = newId(12);
  await run("INSERT INTO comments (id, post_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)", cid, id, g.user!.id, body, now());
  await run("UPDATE posts SET comments = comments + 1 WHERE id = ?", id);
  await notify(post.owner_id, g.user!.id, "comment", id, body);
  return json({ ok: true, comment: { id: cid, body, created_at: now(), handle: g.user!.handle, name: g.user!.name, avatar: g.user!.avatar, badge: await badgeOf(g.user!), user_id: g.user!.id } });
}
