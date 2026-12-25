import { cookies } from "next/headers";
import { z } from "zod";
import { isOwnerId, isProduction, maySignIn, signInOpen } from "./access";
import { appleClientSecret, appleClaims } from "./apple";
import { b64url } from "./encoding";
import { RESERVED_HANDLES, cleanName } from "./profile";
import { env, first, newId, now, run, settings, startSession, warn } from "./server";

export const PROVIDERS = ["github", "google", "apple"] as const;
export type Provider = (typeof PROVIDERS)[number];
export const isProvider = (p: string): p is Provider => (PROVIDERS as readonly string[]).includes(p);

type Profile = { provider: Provider; providerId: string; name: string; login: string; avatar: string | null };

const COLUMN: Record<Provider, string> = { github: "github_id", google: "google_id", apple: "apple_id" };

// A provider is offered only when every secret it needs is set, and while accounts are the admins' alone, only GitHub.
export function configured(e: CloudflareEnv, choice: string): Provider[] {
  const ready: Record<Provider, boolean> = {
    github: !!(e.GITHUB_CLIENT_ID && e.GITHUB_CLIENT_SECRET),
    google: !!(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET),
    apple: !!(e.APPLE_CLIENT_ID && e.APPLE_TEAM_ID && e.APPLE_KEY_ID && e.APPLE_PRIVATE_KEY),
  };
  return PROVIDERS.filter(p => ready[p] && (p === "github" || signInOpen(e, choice)));
}

const oauthCookie = (e: CloudflareEnv) => (isProduction(e) ? "__Host-epx_oauth" : "epx_oauth");
const Saved = z.object({ state: z.string().min(20), verifier: z.string().min(43), nonce: z.string().min(20), next: z.string(), provider: z.enum(PROVIDERS) });

// Only paths on this site. Rejects "//host" and "/\\host", which browsers treat as another site, and control characters.
export function safeNext(n: string | null) {
  return n && n.length < 500 && /^\/(?![/\\])/.test(n) && !/[\\\u0000-\u001f]/.test(n) ? n : "/dashboard";
}

const callbackUrl = (e: CloudflareEnv, p: Provider) => `${e.SITE_URL}/api/auth/${p}/callback`;

export async function beginOAuth(provider: Provider, next: string) {
  const e = await env();
  if (!configured(e, (await settings()).sign_in).includes(provider)) return null;
  const state = newId(32), nonce = newId(32), verifier = newId(64);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  // Apple answers with a form post from its own site, and browsers only send "none" cookies along with that.
  const sameSite = provider === "apple" ? "none" : "lax";
  (await cookies()).set(oauthCookie(e), JSON.stringify({ state, verifier, nonce, next, provider }), { httpOnly: true, secure: isProduction(e), sameSite, path: "/", maxAge: 600 });
  const redirect_uri = callbackUrl(e, provider);
  const pkce = { code_challenge: challenge, code_challenge_method: "S256" };
  const [url, params]: [string, Record<string, string>] =
    provider === "github"
      ? ["https://github.com/login/oauth/authorize", { client_id: e.GITHUB_CLIENT_ID!, redirect_uri, scope: "read:user", state, ...pkce }]
      : provider === "google"
        ? ["https://accounts.google.com/o/oauth2/v2/auth", { client_id: e.GOOGLE_CLIENT_ID!, redirect_uri, response_type: "code", scope: "openid profile", state, prompt: "select_account", ...pkce }]
        : ["https://appleid.apple.com/auth/authorize", { client_id: e.APPLE_CLIENT_ID!, redirect_uri, response_type: "code", response_mode: "form_post", scope: "name", state, nonce }];
  return `${url}?${new URLSearchParams(params)}`;
}

async function getJson<T>(schema: z.ZodType<T>, url: string, init: RequestInit): Promise<T | null> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  const p = schema.safeParse(await r.json().catch(() => null));
  return r.ok && p.success ? p.data : null;
}

const Token = z.object({ access_token: z.string().min(1) });
const GitHubUser = z.object({ id: z.number().int().positive(), login: z.string(), name: z.string().nullish(), avatar_url: z.string().url().nullish() });
const GoogleUser = z.object({ sub: z.string().min(1), name: z.string().nullish(), picture: z.string().url().nullish() });
const AppleName = z.object({ name: z.object({ firstName: z.string().default(""), lastName: z.string().default("") }) });

async function gitHubProfile(e: CloudflareEnv, code: string, verifier: string): Promise<Profile | null> {
  const t = await getJson(Token, "https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ client_id: e.GITHUB_CLIENT_ID, client_secret: e.GITHUB_CLIENT_SECRET, code, redirect_uri: callbackUrl(e, "github"), code_verifier: verifier }),
  });
  const u = t && (await getJson(GitHubUser, "https://api.github.com/user", { headers: { authorization: `Bearer ${t.access_token}`, "user-agent": "Epixo", accept: "application/vnd.github+json" } }));
  return u && { provider: "github", providerId: String(u.id), name: u.name || u.login, login: u.login, avatar: u.avatar_url ?? null };
}

async function googleProfile(e: CloudflareEnv, code: string, verifier: string): Promise<Profile | null> {
  const t = await getJson(Token, "https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ code, client_id: e.GOOGLE_CLIENT_ID!, client_secret: e.GOOGLE_CLIENT_SECRET!, redirect_uri: callbackUrl(e, "google"), grant_type: "authorization_code", code_verifier: verifier }),
  });
  const u = t && (await getJson(GoogleUser, "https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${t.access_token}` } }));
  return u && { provider: "google", providerId: u.sub, name: u.name || "Maker", login: u.name || "maker", avatar: u.picture ?? null };
}

// Apple sends the person's name once, in the form post of their very first sign-in, and has no profile picture.
async function appleProfile(e: CloudflareEnv, code: string, nonce: string, userField: string | null): Promise<Profile | null> {
  const t = await getJson(z.object({ id_token: z.string() }), "https://appleid.apple.com/auth/token", {
    method: "POST",
    body: new URLSearchParams({ code, client_id: e.APPLE_CLIENT_ID!, client_secret: await appleClientSecret(e, now()), redirect_uri: callbackUrl(e, "apple"), grant_type: "authorization_code" }),
  });
  const claims = t && appleClaims(t.id_token, { clientId: e.APPLE_CLIENT_ID!, nonce, now: now() });
  if (!claims) return null;
  let name = "";
  try {
    const n = AppleName.parse(JSON.parse((userField ?? "").slice(0, 2000))).name;
    name = `${n.firstName} ${n.lastName}`.trim();
  } catch {}
  return { provider: "apple", providerId: claims.sub, name: name || "Maker", login: name || "maker", avatar: null };
}

export async function finishOAuth(provider: Provider, code: string, state: string, userField: string | null) {
  const e = await env();
  if (!configured(e, (await settings()).sign_in).includes(provider)) return null;
  const c = await cookies();
  const raw = c.get(oauthCookie(e))?.value;
  c.set(oauthCookie(e), "", { httpOnly: true, secure: isProduction(e), path: "/", maxAge: 0 });
  if (!raw) return null;
  const saved = Saved.parse(JSON.parse(raw));
  if (saved.state !== state || saved.provider !== provider) return null;
  const profile =
    provider === "github" ? await gitHubProfile(e, code, saved.verifier)
    : provider === "google" ? await googleProfile(e, code, saved.verifier)
    : await appleProfile(e, code, saved.nonce, userField);
  if (!profile) return null;
  const known = await first<{ handle: string; suspended_at: number | null; admin: number }>(`SELECT u.handle, u.suspended_at, EXISTS (SELECT 1 FROM admins a WHERE a.user_id = u.id) AS admin FROM users u WHERE u.${COLUMN[provider]} = ?`, profile.providerId);
  if (!maySignIn(e, provider === "github" ? profile.providerId : null, { choice: (await settings()).sign_in, admin: !!known?.admin })) return "/login?error=closed";
  if (known?.suspended_at) {
    await warn("suspended", null, known.handle);
    return "/login?error=suspended";
  }
  await startSession(await upsertUser(profile));
  if (known?.admin || isOwnerId(e, provider === "github" ? profile.providerId : null)) await warn("admin-sign-in", null, known?.handle ?? profile.login);
  return safeNext(saved.next);
}

async function uniqueHandle(base: string, owner: boolean) {
  const clean = base.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "").slice(0, 20);
  const stem = clean.length >= 3 ? clean : "maker";
  if ((owner || !RESERVED_HANDLES.has(stem)) && !(await first("SELECT 1 FROM users WHERE handle = ?", stem))) return stem;
  return `${stem.slice(0, 14)}-${newId(5)}`;
}

export async function upsertUser(p: Profile) {
  const col = COLUMN[p.provider];
  const existing = await first<{ id: string }>(`SELECT id FROM users WHERE ${col} = ?`, p.providerId);
  if (existing) {
    if (p.avatar) await run("UPDATE users SET avatar = ? WHERE id = ? AND (avatar IS NULL OR avatar NOT LIKE '/api/media/%')", p.avatar, existing.id);
    return existing.id;
  }
  const e = await env();
  const id = newId(14);
  const owner = p.provider === "github" && isOwnerId(e, p.providerId), free = (await settings()).ai_free ?? Number(e.FREE_AI_CREDITS || 0);
  await run(
    `INSERT INTO users (id, handle, name, avatar, ${col}, ai_credits, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    id, await uniqueHandle(p.login, owner), cleanName(p.name).slice(0, 60) || "Maker", p.avatar, p.providerId, free, now(),
  );
  return id;
}

// Made-up people for tests on a local copy. The route that uses them is off on the live site.
const TESTERS: Record<string, [id: string, name: string, login: string]> = {
  maker: ["dev-local", "Dev Maker", "devmaker"],
  client: ["dev-client", "Priya Client", "devclient"],
  owner: ["dev-owner", "Ann Owner", "devowner"],
  editor: ["dev-editor", "Ben Editor", "deveditor"],
  viewer: ["dev-viewer", "Vic Viewer", "devviewer"],
  guest: ["dev-guest", "Gus Guest", "devguest"],
};

export async function devLogin(as: string) {
  // "boss" is the owner of this local copy.
  const [providerId, name, login] = as === "boss" ? [(await env()).OWNER_GITHUB_ID ?? "1", "Olive Owner", "devboss"] : (TESTERS[as] ?? TESTERS.maker);
  await startSession(await upsertUser({ provider: "github", providerId, name, login, avatar: null }));
}
