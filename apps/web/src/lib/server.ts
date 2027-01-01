import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies, headers } from "next/headers";
import type { Badge } from "@/components/tick";
import { CHECKED_FOR, FRESH_FOR, isOwnerId, isProduction, maySignIn } from "./access";
import { again } from "./again";
import { HINT } from "./edge";
import { newId } from "./id";
import { now } from "./now";
import { PAUSED, UNKNOWN, readSettings, type Feature, type Settings } from "./settings";
import { mark, masterKey, sameText } from "./two-factor";

export async function env(): Promise<CloudflareEnv> {
  return (await getCloudflareContext({ async: true })).env as CloudflareEnv;
}

export { newId, now };

export async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), x => x.toString(16).padStart(2, "0")).join("");
}

export async function all<T>(sql: string, ...args: unknown[]): Promise<T[]> {
  const e = await env();
  return (await again(sql, () => e.DB.prepare(sql).bind(...args).all<T>())).results ?? [];
}

export async function first<T>(sql: string, ...args: unknown[]): Promise<T | null> {
  const e = await env();
  return (await again(sql, () => e.DB.prepare(sql).bind(...args).first<T>())) ?? null;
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
  // Filled in for the signed-in person only.
  owner: boolean;
  session: string;
  checked_at: number;
  signed_in_at: number;
};

const sessionCookie = (e: CloudflareEnv) => (isProduction(e) ? "__Host-epx_session" : "epx_session");

// The site's settings, remembered for a few seconds so ordinary pages do not wait for them. When they cannot be read, the
// last ones known stay in force.
let known: { at: number; value: Settings } | null = null;
async function readKnown(fresh = false): Promise<Settings | null> {
  if (!fresh && known && Date.now() - known.at < 10_000) return known.value;
  try {
    known = { at: Date.now(), value: readSettings(await all<{ key: string; value: string }>("SELECT key, value FROM settings")) };
  } catch (e) {
    console.error("settings", e);
    if (known) known.at = Date.now() - 8000;
  }
  return known?.value ?? null;
}
export const settings = async (fresh = false): Promise<Settings> => (await readKnown(fresh)) ?? UNKNOWN;

export const today = () => new Date().toISOString().slice(0, 10);

// Something worth a look on the security page. Kept for 90 days, with only part of the address.
export async function warn(kind: string, req: { headers: Headers } | null, who = "", detail = "") {
  await run("INSERT INTO security_events (at, kind, who, place, detail) VALUES (?, ?, ?, ?, ?)", now(), kind, who.slice(0, 60), req ? placeOf(req) : "", detail.slice(0, 200)).catch(() => {});
}

// The country and the first part of the address: enough to notice a stranger, not enough to find a person.
export function placeOf(req: { headers: Headers }) {
  const ip = req.headers.get("cf-connecting-ip") ?? "", part = ip.includes(":") ? ip.split(":").slice(0, 3).join(":") + ":…" : ip.split(".").slice(0, 2).join(".") + (ip ? ".…" : "");
  return [req.headers.get("cf-ipcountry"), part].filter(Boolean).join(" ").slice(0, 60);
}

// What the marks in a session say. They name the session and the person, so a mark copied to another row means nothing.
const ownerText = (sid: string, userId: string, at: number) => `owner ${sid} ${userId} ${at}`;
const checkedText = (sid: string, userId: string, at: number) => `checked ${sid} ${userId} ${at}`;

// Writes down that this browser has just passed two-factor.
export async function passed(u: User): Promise<[sql: string, ...args: unknown[]]> {
  const t = now();
  return ["UPDATE sessions SET checked_at = ?, checked_mark = ? WHERE id = ?", t, await mark(masterKey(await env())!, checkedText(u.session, u.id, t)), u.session];
}

export async function currentUser(): Promise<User | null> {
  const c = await cookies();
  const token = c.get(sessionCookie(await env()))?.value;
  if (!token || token.length < 20) return null;
  const sid = await sha256(token);
  const row = await first<User & { seen_at: number; owner_mark: string; checked_mark: string }>(
    "SELECT u.id, u.handle, u.name, u.avatar, u.github_id, u.bio, u.role, u.plan, u.created_at, u.headline, u.location, u.socials, u.skills, u.hire_open, u.hire_types, u.hire_rate, u.hire_note, u.pinned_post, u.verified, s.id AS session, s.checked_at, s.created_at AS signed_in_at, s.seen_at, s.owner_mark, s.checked_mark FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ? AND u.suspended_at IS NULL",
    sid,
    now(),
  );
  const e = await env();
  if (!row) return null;
  const s = await readKnown();
  // Without the settings nobody can tell whether this person may be here. Saying "signed out" could be untrue.
  if (!s && !isOwnerId(e, row.github_id)) throw new Error("The site's settings could not be read");
  if (!maySignIn(e, row.github_id, (s ?? UNKNOWN).sign_in)) return null;
  const { owner_mark, checked_mark, seen_at, ...user } = row, master = isOwnerId(e, user.github_id) ? masterKey(e) : null;
  // The dashboard believes the marks, not the row: changing the database cannot make someone the owner or skip a code.
  user.owner = !!master && sameText(owner_mark, await mark(master, ownerText(sid, user.id, user.signed_in_at)));
  if (!user.owner || !sameText(checked_mark, await mark(master!, checkedText(sid, user.id, user.checked_at)))) user.checked_at = 0;
  if (now() - seen_at > 3600) {
    await batch([
      ["UPDATE sessions SET seen_at = ? WHERE id = ?", now(), sid],
      ["INSERT OR IGNORE INTO active_days (day, user_id) VALUES (?, ?)", today(), user.id],
    ]).catch(() => {});
  }
  return user;
}

// `owner` is true only when the sign-in itself proved it, never because of what the database says.
export async function startSession(userId: string, owner: boolean) {
  await run("DELETE FROM sessions WHERE user_id = ? AND expires_at < ?", userId, now()).catch(() => {});
  const token = newId(40), sid = await sha256(token), t = now(), h = await headers(), e = await env(), master = owner ? masterKey(e) : null;
  await run("INSERT INTO sessions (id, user_id, expires_at, created_at, agent, place, owner_mark) VALUES (?, ?, ?, ?, ?, ?, ?)", sid, userId, t + 60 * 60 * 24 * 30, t, (h.get("user-agent") ?? "").slice(0, 200), placeOf({ headers: h }), master ? await mark(master, ownerText(sid, userId, t)) : "");
  const c = await cookies();
  c.set(sessionCookie(e), token, { httpOnly: true, secure: isProduction(e), sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  c.set(HINT, "1", { secure: isProduction(e), sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function endSession() {
  const c = await cookies();
  const name = sessionCookie(await env());
  const token = c.get(name)?.value;
  if (token) await run("DELETE FROM sessions WHERE id = ?", await sha256(token));
  c.delete(name);
  c.delete(HINT);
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

// Limits for a minute of ordinary clicking and saving are counted by Cloudflare instead, which writes nothing to the database.
// It counts in each of its places apart, so every limit that protects an account, a key or a mailbox stays with "limit".
async function within(name: string, who: string, max: number, windowSec: number, cost = 1) {
  const e = await env(), counter = windowSec !== 60 ? undefined : max === 60 ? e.MINUTE_60 : max === 120 ? e.MINUTE_120 : max === 240 ? e.MINUTE_240 : undefined, key = `${name}:${who}`;
  if (!counter) return limit(key, max, windowSec, cost);
  return (await Promise.all(Array.from({ length: cost }, () => counter.limit({ key })))).every(r => r.success);
}
export const mcpLimit = (connection: string, messages: number) => within("mcp", connection, 240, 60, messages);

export async function guard(req: Request, opts: { auth?: boolean; feature?: Feature; rate?: [name: string, max: number, windowSec: number]; daily?: number; user?: User } = {}) {
  if (req.method !== "GET" && !(await sameOrigin(req))) {
    if (await limit("cross-site", 60, 3600)) await warn("cross-site", req, "", `${req.headers.get("origin")} to ${new URL(req.url).pathname}`);
    return { error: fail("Cross-site request blocked", 403) };
  }
  const user = opts.user ?? (await currentUser());
  if (opts.auth && !user) return { error: fail("Please sign in", 401) };
  if (req.method !== "GET" && !user?.owner) {
    const s = await settings();
    if (s.read_only) return { error: fail("Epixo is being looked after for a moment. Changes will save again soon.", 503) };
    if (opts.feature && !s[opts.feature]) return { error: fail(PAUSED[opts.feature], 503) };
  }
  if (opts.rate) {
    const [name, max, win] = opts.rate;
    const who = user?.id ?? clientIp(req);
    if (!(await within(name, who, max, win))) {
      if (await limit(`warned:${name}:${who}`, 1, 3600)) await warn("too-many", req, user?.handle ?? "", name);
      return { error: fail("Too many requests. Try again in a minute.", 429) };
    }
    if (opts.daily && !(await limit(`${name}-day:${who}`, opts.daily, 86400))) return { error: fail("You have reached today's limit for this. Try again tomorrow.", 429) };
  }
  return { user };
}

// The one way into every dashboard address. Everyone but the owner is refused with an empty answer, which worker.ts turns
// into the page any made-up address gets.
export async function adminGuard(req: Request, o: { fresh?: boolean; unchecked?: boolean } = {}) {
  const user = await currentUser();
  if (!user?.owner) {
    if (await limit(`admin-refused:${user?.id ?? clientIp(req)}`, 5, 3600)) await warn("refused", req, user?.handle ?? "", new URL(req.url).pathname);
    return { error: new Response(null, { status: 404 }) };
  }
  const g = await guard(req, { user, rate: ["admin", 240, 60] });
  if (g.error) return { error: g.error };
  if (!o.unchecked && now() - user.checked_at > (o.fresh ? FRESH_FOR : CHECKED_FOR)) return { error: json({ error: "Enter a code from your authenticator app.", code: "two-factor" }, 401) };
  return { user };
}

// Makes changes and writes them in the audit log together, so nothing happens without a line about it.
export async function audited(by: User, action: string, target: string, detail: string, steps: [sql: string, ...args: unknown[]][]) {
  return batch([...steps, ["INSERT INTO audit (at, actor_id, actor, action, target, detail) VALUES (?, ?, ?, ?, ?, ?)", now(), by.id, by.handle, action, target.slice(0, 120), detail.slice(0, 500)]]);
}

// The tick beside a name: blue for the owner, green for makers the owner has verified. For queries where users is "u".
export async function badgeSql() {
  const id = (await env()).OWNER_GITHUB_ID ?? "";
  return `CASE WHEN u.github_id = '${/^\d+$/.test(id) ? id : "nobody"}' THEN 'admin' WHEN u.verified = 1 THEN 'verified' END AS badge`;
}

export const badgeOf = async (u: User): Promise<Badge> => (isOwnerId(await env(), u.github_id) ? "admin" : u.verified ? "verified" : null);
