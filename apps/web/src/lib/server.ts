import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import type { Badge } from "@/components/tick";

export async function env(): Promise<CloudflareEnv> {
  return (await getCloudflareContext({ async: true })).env as CloudflareEnv;
}

export const now = () => Math.floor(Date.now() / 1000);

export function newId(len = 12) {
  const a = "abcdefghijkmnpqrstuvwxyz23456789";
  const b = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(b, x => a[x % a.length]).join("");
}

export async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), x => x.toString(16).padStart(2, "0")).join("");
}

export async function all<T>(sql: string, ...args: unknown[]): Promise<T[]> {
  const e = await env();
  return (await e.DB.prepare(sql).bind(...args).all<T>()).results ?? [];
}

export async function first<T>(sql: string, ...args: unknown[]): Promise<T | null> {
  const e = await env();
  return (await e.DB.prepare(sql).bind(...args).first<T>()) ?? null;
}

export async function run(sql: string, ...args: unknown[]) {
  const e = await env();
  return e.DB.prepare(sql).bind(...args).run();
}

// Several changes that all happen or none do.
export async function batch(steps: [sql: string, ...args: unknown[]][]) {
  const e = await env();
  return e.DB.batch(steps.map(([sql, ...args]) => e.DB.prepare(sql).bind(...args)));
}

export type User = {
  id: string;
  handle: string;
  name: string;
  avatar: string | null;
  github_id: string | null;
  bio: string | null;
  role: string;
  plan: string;
  ai_credits: number;
  created_at: number;
  headline: string;
  location: string;
  socials: string;
  skills: string;
  hire_open: number;
  hire_types: string;
  hire_rate: string;
  hire_note: string;
  pinned_post: string | null;
  verified: number;
};

export const isProduction = (e: CloudflareEnv) => e.SITE_URL.startsWith("https://");
const sessionCookie = (e: CloudflareEnv) => (isProduction(e) ? "__Host-epx_session" : "epx_session");

export async function currentUser(): Promise<User | null> {
  const c = await cookies();
  const token = c.get(sessionCookie(await env()))?.value;
  if (!token || token.length < 20) return null;
  const sid = await sha256(token);
  return first<User>(
    "SELECT u.id, u.handle, u.name, u.avatar, u.github_id, u.bio, u.role, u.plan, u.ai_credits, u.created_at, u.headline, u.location, u.socials, u.skills, u.hire_open, u.hire_types, u.hire_rate, u.hire_note, u.pinned_post, u.verified FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?",
    sid,
    now(),
  );
}

export async function startSession(userId: string) {
  await run("DELETE FROM sessions WHERE user_id = ? AND expires_at < ?", userId, now()).catch(() => {});
  const token = newId(40);
  await run("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)", await sha256(token), userId, now() + 60 * 60 * 24 * 30);
  const e = await env();
  const c = await cookies();
  c.set(sessionCookie(e), token, { httpOnly: true, secure: isProduction(e), sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function endSession() {
  const c = await cookies();
  const name = sessionCookie(await env());
  const token = c.get(name)?.value;
  if (token) await run("DELETE FROM sessions WHERE id = ?", await sha256(token));
  c.delete(name);
}

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

export function fail(message: string, status = 400) {
  return json({ error: message }, status);
}

export async function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return req.method === "GET";
  const e = await env();
  try {
    return new URL(origin).host === new URL(req.url).host || origin === e.SITE_URL;
  } catch {
    return false;
  }
}

// The address used for rate limits. One home or phone gets a whole IPv6 /64, so those share a limit.
export function clientIp(req: Request) {
  const ip = req.headers.get("cf-connecting-ip") ?? "local";
  return ip.includes(":") ? ip.split(":").slice(0, 4).join(":") : ip;
}

// Counts and checks in one statement, so requests sent at the same moment cannot slip past the limit.
export async function limit(key: string, max: number, windowSec: number, cost = 1) {
  const t = now();
  const row = await first<{ count: number }>(
    `INSERT INTO rate (key, count, reset_at) VALUES (?1, ?2, ?3)
     ON CONFLICT(key) DO UPDATE SET count = CASE WHEN reset_at <= ?4 THEN ?2 ELSE count + ?2 END, reset_at = CASE WHEN reset_at <= ?4 THEN ?3 ELSE reset_at END
     RETURNING count`,
    key, cost, t + windowSec, t,
  );
  return (row?.count ?? 0) <= max;
}

export async function guard(req: Request, opts: { auth?: boolean; rate?: [name: string, max: number, windowSec: number]; daily?: number } = {}) {
  if (req.method !== "GET" && !(await sameOrigin(req))) return { error: fail("Cross-site request blocked", 403) };
  const user = await currentUser();
  if (opts.auth && !user) return { error: fail("Please sign in", 401) };
  if (opts.rate) {
    const [name, max, win] = opts.rate;
    const who = user?.id ?? clientIp(req);
    if (!(await limit(`${name}:${who}`, max, win))) return { error: fail("Too many requests. Try again in a minute.", 429) };
    if (opts.daily && !(await limit(`${name}-day:${who}`, opts.daily, 86400))) return { error: fail("You have reached today's limit for this. Try again tomorrow.", 429) };
  }
  return { user };
}

export const adminIds = (e: CloudflareEnv) => (e.ADMIN_GITHUB_IDS ?? "").split(",").map(s => s.trim()).filter(s => /^\d+$/.test(s));

// Moderators are named by GitHub account number, which nobody else can take, unlike a handle.
export async function isAdmin(u: User | null) {
  if (!u) return false;
  if (u.role === "admin") return true;
  return !!u.github_id && adminIds(await env()).includes(u.github_id);
}

// The tick beside a name: blue for admins, green for makers an admin has verified. For queries where users is "u".
export async function badgeSql() {
  const ids = adminIds(await env()).map(id => `'${id}'`).join(",");
  return `CASE WHEN u.role = 'admin'${ids ? ` OR u.github_id IN (${ids})` : ""} THEN 'admin' WHEN u.verified = 1 THEN 'verified' END AS badge`;
}

export const badgeOf = async (u: User): Promise<Badge> => ((await isAdmin(u)) ? "admin" : u.verified ? "verified" : null);
