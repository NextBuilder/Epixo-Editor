import { manageable } from "@/lib/admin";
import { adminGuard, audited, fail, first, json } from "@/lib/server";

// Signs a browser out. `id` is the start of the session's fingerprint, or "all-" and an account for every browser they use.
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const g = await adminGuard(req, "owner");
  if (g.error) return g.error;
  const { id } = await ctx.params;
  if (id.startsWith("all-")) {
    const t = await manageable(g.staff, id.slice(4));
    if (!t) return fail("Not found", 404);
    await audited(g.user, "Signed someone out everywhere", `@${t.handle}`, "", [["DELETE FROM sessions WHERE user_id = ?", t.id]]);
    return json({ ok: true });
  }
  const s = /^[a-f0-9]{16}$/.test(id) ? await first<{ id: string; handle: string }>("SELECT s.id, u.handle FROM sessions s JOIN users u ON u.id = s.user_id WHERE substr(s.id, 1, 16) = ?", id) : null;
  if (!s) return fail("Not found", 404);
  await audited(g.user, "Signed a browser out", `@${s.handle}`, "", [["DELETE FROM sessions WHERE id = ?", s.id]]);
  return json({ ok: true });
}
