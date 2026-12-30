import { RANK } from "@/lib/rank";
import { z } from "zod";
import { deletePost } from "@/lib/account";
import { adminGuard, all, audited, fail, first, json, now } from "@/lib/server";

const Patch = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(2000).optional(),
  tags: z.string().max(200).transform(s => [...new Set(s.toLowerCase().split(/[\s,]+/).map(t => t.replace(/[^a-z0-9-]/g, "").slice(0, 20)).filter(Boolean))].slice(0, 6).join(",")).optional(),
  featured: z.boolean().optional(),
  shown: z.boolean().optional(),
  clear_reports: z.literal(true).optional(),
}).strict();

type Ctx = { params: Promise<{ id: string }> };
const find = async (ctx: Ctx) => first<{ id: string; title: string; hidden: number; images: string; handle: string }>("SELECT p.id, p.title, p.hidden, p.images, u.handle FROM posts p JOIN users u ON u.id = p.owner_id WHERE p.id = ?", (await ctx.params).id);

export async function GET(req: Request, ctx: Ctx) {
  const g = await adminGuard(req);
  if (g.error) return g.error;
  const id = (await ctx.params).id;
  const [reports, comments] = await Promise.all([
    all("SELECT r.reason, r.created_at, u.handle FROM reports r JOIN users u ON u.id = r.user_id WHERE r.post_id = ? ORDER BY r.created_at DESC LIMIT 50", id),
    all("SELECT c.id, c.body, c.created_at, u.handle, u.name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? ORDER BY c.created_at DESC LIMIT 100", id),
  ]);
  return json({ reports, comments });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const g = await adminGuard(req);
  if (g.error) return g.error;
  const post = await find(ctx), p = Patch.safeParse(await req.json().catch(() => null));
  if (!post) return fail("Not found", 404);
  if (!p.success) return fail("Titles are 2 to 80 characters, and descriptions up to 2,000.");
  const d = p.data, steps: [string, ...unknown[]][] = [];
  for (const k of ["title", "description", "tags"] as const) if (d[k] !== undefined) steps.push([`UPDATE posts SET ${k} = ? WHERE id = ?`, d[k], post.id]);
  if (d.featured !== undefined) steps.push(["UPDATE posts SET featured_at = ? WHERE id = ?", d.featured ? now() : null, post.id], [`UPDATE posts SET hot = ${RANK} WHERE id = ?`, post.id]);
  if (d.shown !== undefined) steps.push(["UPDATE posts SET hidden = ? WHERE id = ?", d.shown ? 0 : 1, post.id]);
  if (d.clear_reports) steps.push(["DELETE FROM reports WHERE post_id = ?", post.id]);
  if (!steps.length) return fail("Nothing to change.");
  const action = d.shown === true ? (post.hidden === 2 ? "Approved a project" : "Showed a project") : d.shown === false ? "Hid a project" : d.featured !== undefined ? (d.featured ? "Featured a project" : "Stopped featuring a project") : d.clear_reports ? "Cleared reports" : "Edited a project";
  await audited(g.user, action, post.title, `by @${post.handle}, ${post.id}`, steps);
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await adminGuard(req);
  if (g.error) return g.error;
  const post = await find(ctx);
  if (!post) return fail("Not found", 404);
  await audited(g.user, "Removed a project", post.title, `by @${post.handle}, ${post.id}`, []);
  await deletePost(post.id, post.images);
  return json({ ok: true });
}
