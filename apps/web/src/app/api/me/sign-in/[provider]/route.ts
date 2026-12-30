import { beforeLinking, isOwnerId, linkable } from "@/lib/access";
import { twoFactorOf } from "@/lib/admin";
import { beginOAuth, isProvider, unlink } from "@/lib/auth";
import { env, fail, guard, json, now, type User } from "@/lib/server";

type Ctx = { params: Promise<{ provider: string }> };
const FIRST = { "sign-in": "Sign in again to change this.", "two-factor": "Enter a code from your authenticator app." };

async function ready(req: Request) {
  const g = await guard(req, { auth: true, rate: ["sign-in-methods", 30, 3600] });
  if (g.error) return { error: g.error };
  const e = await env(), user = g.user as User, first = beforeLinking(e, user, now());
  if (first === "two-factor" && !(await twoFactorOf(user.id))?.confirmed_at) return { error: fail("Open Admin and set up two-factor first.", 409) };
  return first ? { error: json({ error: FIRST[first], code: first }, 401) } : { e, user };
}

// Starts linking: answers with the provider's address. The rest happens in the ordinary sign-in answer.
export async function POST(req: Request, ctx: Ctx) {
  const r = await ready(req), { provider } = await ctx.params;
  if (r.error) return r.error;
  const url = isProvider(provider) && linkable(r.e, r.user.github_id).includes(provider) ? await beginOAuth(provider, "/settings", r.user.session) : null;
  return url ? json({ url }) : fail("That way to sign in is not available.", 404);
}

export async function DELETE(req: Request, ctx: Ctx) {
  const r = await ready(req), { provider } = await ctx.params;
  if (r.error) return r.error;
  if (!isProvider(provider)) return fail("That way to sign in is not available.", 404);
  if (provider === "github" && isOwnerId(r.e, r.user.github_id)) return fail("This GitHub account is what makes you the owner, so it stays linked.", 403);
  return (await unlink(r.e, r.user, provider)) ? json({ ok: true }) : fail("This is your only way to sign in. Link another one first.", 409);
}
