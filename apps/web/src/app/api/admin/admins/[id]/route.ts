import { z } from "zod";
import { PERMISSIONS, type Permission } from "@/lib/access";
import { manageable } from "@/lib/admin";
import { adminGuard, audited, fail, first, json, now } from "@/lib/server";

const Body = z.object({ title: z.string().trim().min(2).max(30), permissions: z.array(z.enum(PERMISSIONS.map(p => p[0]) as [Permission, ...Permission[]])).min(1) }).strict();
type Ctx = { params: Promise<{ id: string }> };

// Only the owner reaches any of this. `id` is an account, or a handle when someone is added.
export async function PUT(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Give the role a name and at least one permission.");
  const key = decodeURIComponent((await ctx.params).id).toLowerCase().replace(/^@/, "");
  const who = await first<{ id: string }>("SELECT id FROM users WHERE id = ?1 OR handle = ?1", key);
  if (!who) return fail("There is no account with that handle.", 404);
  const t = await manageable(g.staff, who.id);
  if (!t) return fail("The owner cannot be given a role.", 403);
  if (t.suspended_at) return fail("This account is suspended.");
  const d = p.data;
  await audited(g.user, t.admin ? "Changed an admin's role" : "Appointed an admin", `@${t.handle}`, `${d.title}: ${d.permissions.join(", ")}`, [
    ["INSERT INTO admins (user_id, title, permissions, created_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(user_id) DO UPDATE SET title = ?2, permissions = ?3", t.id, d.title, [...new Set(d.permissions)].join(","), now()],
  ]);
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  const t = await manageable(g.staff, (await ctx.params).id);
  if (!t?.admin) return fail("Not found", 404);
  await audited(g.user, "Removed an admin", `@${t.handle}`, "", [["DELETE FROM admins WHERE user_id = ?", t.id], ["DELETE FROM two_factor WHERE user_id = ?", t.id], ["DELETE FROM sessions WHERE user_id = ?", t.id]]);
  return json({ ok: true });
}

// Clears an admin's two-factor after they lose their phone. They set it up again the next time they sign in.
export async function PATCH(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  const t = await manageable(g.staff, (await ctx.params).id);
  if (!t?.admin) return fail("Not found", 404);
  await audited(g.user, "Reset an admin's two-factor", `@${t.handle}`, "", [["DELETE FROM two_factor WHERE user_id = ?", t.id], ["DELETE FROM sessions WHERE user_id = ?", t.id]]);
  return json({ ok: true });
}
