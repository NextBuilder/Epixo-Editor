import { deletePost } from "@/lib/account";
import { fail, first, guard, json } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  const post = await first<{ owner_id: string; images: string }>("SELECT owner_id, images FROM posts WHERE id = ?", id);
  if (!post) return fail("Not found", 404);
  if (post.owner_id !== g.user!.id) return fail("Not allowed", 403);
  await deletePost(id, post.images);
  return json({ ok: true });
}
