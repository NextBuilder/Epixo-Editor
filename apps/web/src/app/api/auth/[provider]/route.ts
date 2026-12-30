import { isProduction } from "@/lib/access";
import { redirect } from "next/navigation";
import { beginOAuth, devLogin, isProvider, safeNext } from "@/lib/auth";
import { clientIp, env, fail, limit } from "@/lib/server";

export async function GET(req: Request, ctx: { params: Promise<{ provider: string }> }) {
  const { provider } = await ctx.params;
  const q = new URL(req.url).searchParams;
  const next = safeNext(q.get("next"));
  if (!(await limit(`login:${clientIp(req)}`, 300, 600))) return fail("Too many sign-in attempts. Try again in a few minutes.", 429);
  if (provider === "dev") {
    const e = await env();
    if (e.DEV_LOGIN !== "1" || isProduction(e)) return fail("Not found", 404);
    await devLogin(q.get("as") ?? "maker");
    redirect(next);
  }
  if (!isProvider(provider)) return fail("Unknown sign-in method", 404);
  redirect((await beginOAuth(provider, next)) ?? "/login?error=not-configured");
}
