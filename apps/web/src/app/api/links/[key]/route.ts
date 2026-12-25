import { fail, guard } from "@/lib/server";
import { linkedProject } from "@/lib/links";

type Ctx = { params: Promise<{ key: string }> };

export async function GET(req: Request, ctx: Ctx) {
  const g = await guard(req, { rate: ["link", 120, 60] });
  if (g.error) return g.error;
  const p = await linkedProject((await ctx.params).key);
  return p ? new Response(p.json, { headers: { "content-type": "application/json", "cache-control": "no-store" } }) : fail("This link no longer works.", 404);
}
