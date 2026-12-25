import { adminGuard, audited, fail, first, json } from "@/lib/server";

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const g = await adminGuard(req, "projects");
  if (g.error) return g.error;
  const c = await first<{ id: string; post_id: string; body: string; handle: string }>("SELECT c.id, c.post_id, c.body, u.handle FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?", (await ctx.params).id);
  if (!c) return fail("Not found", 404);
  await audited(g.user, "Removed a comment", `@${c.handle}`, c.body.slice(0, 200), [["DELETE FROM comments WHERE id = ?", c.id], ["UPDATE posts SET comments = MAX(comments - 1, 0) WHERE id = ?", c.post_id]]);
  return json({ ok: true });
}
