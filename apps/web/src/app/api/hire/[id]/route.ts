import { z } from "zod";
import { fail, guard, json, run } from "@/lib/server";

const Patch = z.object({ status: z.enum(["new", "read", "replied", "archived"]) });

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Bad status");
  const r = await run("UPDATE hire_requests SET status = ? WHERE id = ? AND to_user = ?", p.data.status, id, g.user!.id);
  if (!r.meta.changes) return fail("Not found", 404);
  return json({ ok: true });
}
