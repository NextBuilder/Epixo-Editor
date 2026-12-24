import { z } from "zod";
import { fail, guard, isAdmin, json, run } from "@/lib/server";

const Body = z.object({ verified: z.boolean() });

export async function POST(req: Request, ctx: { params: Promise<{ handle: string }> }) {
  const { handle } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["verify", 60, 60] });
  if (g.error) return g.error;
  if (!(await isAdmin(g.user))) return fail("Not allowed", 403);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Bad request");
  const { changes } = (await run("UPDATE users SET verified = ? WHERE handle = ?", p.data.verified ? 1 : 0, handle.toLowerCase())).meta;
  return changes ? json({ ok: true }) : fail("Maker not found", 404);
}
