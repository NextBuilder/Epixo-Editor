import { cookies, headers } from "next/headers";
import { z } from "zod";
import { PROVIDERS, admit, beforeLinking, configured, isOwnerGoogle, isOwnerId, isProduction, offered, type Provider } from "./access";
import { appleClientSecret, appleClaims } from "./apple";
import { b64url } from "./encoding";
import { signInNote } from "./format";
import { notify } from "./notify";
import { RESERVED_HANDLES, cleanName } from "./profile";
import { audited, currentUser, env, first, newId, now, run, settings, startSession, warn, type User } from "./server";

export const isProvider = (p: string): p is Provider => (PROVIDERS as readonly string[]).includes(p);

type Profile = { provider: Provider; providerId: string; name: string; login: string; avatar: string | null };

export const COLUMN: Record<Provider, string> = { github: "github_id", google: "google_id", apple: "apple_id" };
export const LABEL: Record<Provider, string> = { github: "GitHub", google: "Google", apple: "Apple" };

// Made-up answers for tests on a local copy. The live site always asks the real provider.
const at = (e: CloudflareEnv, url: string) => (e.DEV_OAUTH && !isProduction(e) ? url.replace("https://", `${e.DEV_OAUTH}/`) : url);

const oauthCookie = (e: CloudflareEnv) => (isProduction(e) ? "__Host-epx_oauth" : "epx_oauth");
const Saved = z.object({ state: z.string().min(20), verifier: z.string().min(43), nonce: z.string().min(20), next: z.string(), provider: z.enum(PROVIDERS), link: z.string().optional() });

// Only paths on this site. Rejects "//host" and "/\\host", which browsers treat as another site, and control characters.
export function safeNext(n: string | null) {
  return n && n.length < 500 && /^\/(?![/\\])/.test(n) && !/[\\\u0000-\u001f]/.test(n) ? n : "/dashboard";
}

const callbackUrl = (e: CloudflareEnv, p: Provider) => `${e.SITE_URL}/api/auth/${p}/callback`;

// `link` is the session that asked to add this provider to its account, instead of signing in.
export async function beginOAuth(provider: Provider, next: string, link?: string) {
  const e = await env();
  if (!(link ? configured(e) : offered(e, (await settings()).sign_in)).includes(provider)) return null;
  const state = newId(32), nonce = newId(32), verifier = newId(64);
  const challenge = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  // Apple answers with a form post from its own site, and browsers only send "none" cookies along with that.
  const sameSite = provider === "apple" ? "none" : "lax", secure = isProduction(e) || sameSite === "none";
  (await cookies()).set(oauthCookie(e), JSON.stringify({ state, verifier, nonce, next, provider, link }), { httpOnly: true, secure, sameSite, path: "/", maxAge: 600 });
  const redirect_uri = callbackUrl(e, provider);
  const pkce = { code_challenge: challenge, code_challenge_method: "S256" };
  const [url, params]: [string, Record<string, string>] =
    provider === "github"
      ? ["https://github.com/login/oauth/authorize", { client_id: e.GITHUB_CLIENT_ID!, redirect_uri, scope: "read:user", state, ...pkce }]
      : provider === "google"
        ? ["https://accounts.google.com/o/oauth2/v2/auth", { client_id: e.GOOGLE_CLIENT_ID!, redirect_uri, response_type: "code", scope: "openid profile", state, prompt: "select_account", ...pkce }]
        : ["https://appleid.apple.com/auth/authorize", { client_id: e.APPLE_CLIENT_ID!, redirect_uri, response_type: "code", response_mode: "form_post", scope: "name", state, nonce }];
  return `${at(e, url)}?${new URLSearchParams(params)}`;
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
  const t = await getJson(Token, at(e, "https://github.com/login/oauth/access_token"), {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify({ client_id: e.GITHUB_CLIENT_ID, client_secret: e.GITHUB_CLIENT_SECRET, code, redirect_uri: callbackUrl(e, "github"), code_verifier: verifier }),
  });
  const u = t && (await getJson(GitHubUser, at(e, "https://api.github.com/user"), { headers: { authorization: `Bearer ${t.access_token}`, "user-agent": "Epixo", accept: "application/vnd.github+json" } }));
  return u && { provider: "github", providerId: String(u.id), name: u.name || u.login, login: u.login, avatar: u.avatar_url ?? null };
}

async function googleProfile(e: CloudflareEnv, code: string, verifier: string): Promise<Profile | null> {
  const t = await getJson(Token, at(e, "https://oauth2.googleapis.com/token"), {
    method: "POST",
    body: new URLSearchParams({ code, client_id: e.GOOGLE_CLIENT_ID!, client_secret: e.GOOGLE_CLIENT_SECRET!, redirect_uri: callbackUrl(e, "google"), grant_type: "authorization_code", code_verifier: verifier }),
  });
  const u = t && (await getJson(GoogleUser, at(e, "https://openidconnect.googleapis.com/v1/userinfo"), { headers: { authorization: `Bearer ${t.access_token}` } }));
  return u && { provider: "google", providerId: u.sub, name: u.name || "Maker", login: u.name || "maker", avatar: u.picture ?? null };
}

// Apple sends the person's name once, in the form post of their very first sign-in, and has no profile picture.
async function appleProfile(e: CloudflareEnv, code: string, nonce: string, userField: string | null): Promise<Profile | null> {
  const t = await getJson(z.object({ id_token: z.string() }), at(e, "https://appleid.apple.com/auth/token"), {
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

async function savedStart(e: CloudflareEnv) {
  const raw = (await cookies()).get(oauthCookie(e))?.value;
  return raw ? Saved.parse(JSON.parse(raw)) : null;
}
// Whether the provider is answering someone who is adding it to their account.
export const isLinking = async () => !!(await savedStart(await env()).catch(() => null))?.link;

export async function finishOAuth(provider: Provider, code: string, state: string, userField: string | null) {
  const e = await env(), saved = await savedStart(e);
  (await cookies()).set(oauthCookie(e), "", { httpOnly: true, secure: isProduction(e), path: "/", maxAge: 0 });
  if (!saved || saved.state !== state || saved.provider !== provider) return null;
  const choice = (await settings()).sign_in;
  if (!(saved.link ? configured(e) : offered(e, choice)).includes(provider)) return null;
  const profile =
    provider === "github" ? await gitHubProfile(e, code, saved.verifier)
    : provider === "google" ? await googleProfile(e, code, saved.verifier)
    : await appleProfile(e, code, saved.nonce, userField);
  if (!profile) return null;
  if (saved.link) return finishLink(e, saved.link, profile);
  const known = await first<{ handle: string; github_id: string | null; suspended_at: number | null }>(`SELECT handle, github_id, suspended_at FROM users WHERE ${COLUMN[provider]} = ?`, profile.providerId);
  const answer = admit(e, provider, profile.providerId, known, choice);
  if (answer === "refused") await warn("owner-refused", { headers: await headers() }, known!.handle, `${provider} account ${profile.providerId}`);
  if (answer === "link-first") return "/login?error=link";
  if (answer === "closed" || answer === "refused") return "/login?error=closed";
  if (known?.suspended_at) {
    await warn("suspended", { headers: await headers() }, known.handle);
    return "/login?error=suspended";
  }
  await enter(await upsertUser(profile), answer === "owner");
  return safeNext(saved.next);
}

// Starts the session, and tells the owner about every new one.
async function enter(userId: string, owner: boolean) {
  await startSession(userId, owner);
  if (!owner) return;
  const h = await headers(), note = signInNote(h);
  await notify(userId, null, "sign-in", null, note);
  await warn("admin-sign-in", { headers: h }, "", note);
}

export const NUMBER_COOKIE = "epx_number";

// Adds a provider to the account that asked. It never joins two accounts, and never looks at names or email addresses.
async function finishLink(e: CloudflareEnv, session: string, p: Profile) {
  const u = await currentUser(), column = COLUMN[p.provider];
  if (!u || u.session !== session) return "/settings?link=failed";
  if (beforeLinking(e, u, now())) return "/settings?link=again";
  const named = p.provider === "google" ? isOwnerGoogle(e, p.providerId) : p.provider === "github" && isOwnerId(e, p.providerId);
  if (isOwnerId(e, u.github_id) && !named) {
    // Shown once to the owner, so it can be added to the deployed settings. A cookie keeps it out of the address.
    (await cookies()).set(NUMBER_COOKIE, p.providerId, { httpOnly: true, secure: isProduction(e), sameSite: "lax", path: "/settings", maxAge: 300 });
    return "/settings?link=number";
  }
  if (named && !isOwnerId(e, u.github_id)) return "/settings?link=taken";
  const done = await run(`UPDATE users SET ${column} = ?1 WHERE id = ?2 AND ${column} IS NULL AND NOT EXISTS (SELECT 1 FROM users WHERE ${column} = ?1)`, p.providerId, u.id).then(r => r.meta.changes === 1, () => false);
  if (!done) return "/settings?link=taken";
  if (u.owner) await audited(u, `Linked ${LABEL[p.provider]}`, `@${u.handle}`, p.providerId, []);
  return "/settings?link=done";
}

// Removes a provider, unless it is the last one that still works here. Other browsers are signed out, in case one of them
// came in with it.
export async function unlink(e: CloudflareEnv, u: User, provider: Provider) {
  const others = configured(e).filter(p => p !== provider).map(p => `${COLUMN[p]} IS NOT NULL`);
  if (!others.length) return false;
  if ((await run(`UPDATE users SET ${COLUMN[provider]} = NULL WHERE id = ? AND ${COLUMN[provider]} IS NOT NULL AND (${others.join(" OR ")})`, u.id)).meta.changes !== 1) return false;
  await run("DELETE FROM sessions WHERE user_id = ? AND id != ?", u.id, u.session);
  if (u.owner) await audited(u, `Unlinked ${LABEL[provider]}`, `@${u.handle}`, "", []);
  return true;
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
    // With several providers linked, the picture comes from GitHub, so it does not change with each sign-in.
    if (p.avatar) await run("UPDATE users SET avatar = ?1 WHERE id = ?2 AND (avatar IS NULL OR (avatar NOT LIKE '/api/media/%' AND (?3 = 'github' OR github_id IS NULL)))", p.avatar, existing.id, p.provider);
    return existing.id;
  }
  const e = await env();
  const id = newId(14);
  const owner = p.provider === "github" && isOwnerId(e, p.providerId);
  await run(
    `INSERT INTO users (id, handle, name, avatar, ${col}, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    id, await uniqueHandle(p.login, owner), cleanName(p.name).slice(0, 60) || "Maker", p.avatar, p.providerId, now(),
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
  await enter(await upsertUser({ provider: "github", providerId, name, login, avatar: null }), as === "boss");
}
