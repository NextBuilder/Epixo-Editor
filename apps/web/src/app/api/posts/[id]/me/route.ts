import { listComments } from "@/lib/comments";
import { currentUser, fail, first, json } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };
type Row = { owner_id: string; project_id: string | null; hidden: number; suspended_at: number | null; updated: number; likes: number; liked: number; saved: number; following: number };

// What a project's page shows only to the person looking at it. Everything else on that page is the same for everybody.
export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params, user = await currentUser();
  if (!user) return json({ user: null });
  const p = await first<Row>(
    `SELECT p.owner_id, p.project_id, p.hidden, u.suspended_at, p.updated_at AS updated, p.likes, EXISTS (SELECT 1 FROM likes WHERE post_id = p.id AND user_id = ?2) AS liked,
     EXISTS (SELECT 1 FROM saves WHERE post_id = p.id AND user_id = ?2) AS saved, EXISTS (SELECT 1 FROM follows WHERE follower_id = ?2 AND followee_id = p.owner_id) AS following
     FROM posts p JOIN users u ON u.id = p.owner_id WHERE p.id = ?1`, id, user.id);
  const mine = p?.owner_id === user.id;
  if (!p || ((p.hidden || p.suspended_at) && !mine && !user.owner)) return fail("Not found", 404);
  const res = json({
    user: { id: user.id, name: user.name, avatar: user.avatar }, mine, project: mine ? p.project_id : null, ...(user.owner && { manage: `/admin/projects?q=${id}` }),
    updated: p.updated, likes: p.likes, liked: !!p.liked, saved: !!p.saved, following: !!p.following, comments: await listComments(id),
  });
  // worker.ts adds this to the views and takes the line off.
  if (!mine) res.headers.set("x-epixo-view", id);
  return res;
}
