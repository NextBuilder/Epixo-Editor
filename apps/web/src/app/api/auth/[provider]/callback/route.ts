import { finishOAuth, isLinking, isProvider } from "@/lib/auth";
import { clientIp, fail, limit } from "@/lib/server";

type Ctx = { params: Promise<{ provider: string }> };

// 303 turns Apple's form post into an ordinary page visit.
const go = (path: string) => new Response(null, { status: 303, headers: { location: path, "cache-control": "no-store" } });

async function finish(req: Request, ctx: Ctx, q: { get(name: string): unknown }) {
  const { provider } = await ctx.params;
  if (!(await limit(`callback:${clientIp(req)}`, 300, 600))) return fail("Too many sign-in attempts. Try again in a few minutes.", 429);
  const text = (k: string) => { const v = q.get(k); return typeof v === "string" ? v : ""; };
  const code = text("code"), state = text("state");
  const back = (await isLinking()) ? "/settings?link=" : "/login?error=";
  if (/^(user_cancelled_authorize|access_denied)$/.test(text("error"))) return go(back + "cancelled");
  if (!isProvider(provider) || !code || !state) return go(back + "failed");
  const next = await finishOAuth(provider, code, state, text("user") || null).catch(e => {
    console.error("sign-in failed", provider, e instanceof Error ? e.message : e);
    return null;
  });
  return go(next ?? back + "failed");
}

export async function GET(req: Request, ctx: Ctx) {
  if ((await ctx.params).provider === "apple" && !(await isLinking())) return go("/login?error=failed");
  return finish(req, ctx, new URL(req.url).searchParams);
}

// Only Apple posts its answer. The state cookie proves this browser started the sign-in.
export async function POST(req: Request, ctx: Ctx) {
  if ((await ctx.params).provider !== "apple") return fail("Not found", 404);
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return fail("That request is too large.", 413);
  const form = await req.formData().catch(() => null);
  // Browsers leave the session cookie out of a post from another site, and linking needs it. Coming back as a page visit brings it along.
  if (form && (await isLinking())) return go(`/api/auth/apple/callback?${new URLSearchParams([...form].flatMap(([k, v]) => (/^(code|state|error)$/.test(k) && typeof v === "string" ? [[k, v]] : [])))}`);
  return form ? finish(req, ctx, form) : go("/login?error=failed");
}
