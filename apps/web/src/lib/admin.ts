import { notFound, redirect } from "next/navigation";
import { CHECKED_FOR, isOwnerId } from "./access";
import { databaseUse, filesUse } from "./growth";
import { imagesOf } from "./pictures-of";
import { todaysUse } from "./usage";
import { checkCode, mark, masterKey, sameText, unseal } from "./two-factor";
import { all, badgeSql, currentUser, env, first, limit, now, run, warn, type User } from "./server";
import type { Badge } from "@/components/tick";

// The check every dashboard page starts with. Everyone but the owner sees the usual "not found" page.
export async function adminPage(): Promise<User> {
  const user = await currentUser();
  if (!user?.owner) notFound();
  if (now() - user.checked_at > CHECKED_FOR) redirect("/admin/verify");
  return user;
}

const bytes = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
export const toBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));

export type TwoFactor = { secret: string; confirmed_at: number | null; last_step: number; codes: string };
export const twoFactorOf = (userId: string) => first<TwoFactor>("SELECT secret, confirmed_at, last_step, codes FROM two_factor WHERE user_id = ?", userId);

export async function openSecret(row: TwoFactor, userId: string) {
  const master = masterKey(await env()), open = master ? await unseal(bytes(row.secret), master, `two-factor ${userId}`) : null;
  return open && new TextDecoder().decode(open);
}

// Recovery codes are kept as proofs made with the site's key, so one written into the database by hand does not work.
export const recoveryHash = async (userId: string, code: string) => mark(masterKey(await env()) ?? "", `recovery ${userId} ${code}`);

// Checks a six-digit code, or a recovery code when `recovery` allows one. Each works once. Ten wrong tries lock this for an hour.
export async function verifyCode(req: Request, user: User, row: TwoFactor, given: string, recovery = true): Promise<"ok" | "wrong" | "locked" | "no-key"> {
  if (!(await limit(`two-factor:${user.id}`, 10, 3600))) {
    if (await limit(`two-factor-warned:${user.id}`, 1, 3600)) await warn("locked", req, user.handle);
    return "locked";
  }
  const code = given.toLowerCase().replace(/[^a-z0-9]/g, ""), secret = await openSecret(row, user.id);
  if (!secret) return "no-key";
  let ok = false;
  if (/^\d{6}$/.test(code)) {
    const step = await checkCode(secret, code, now(), row.last_step);
    // Only one request can move the step forward, so two at the same moment cannot both use a code.
    ok = !!step && (await run("UPDATE two_factor SET last_step = ? WHERE user_id = ? AND last_step < ?", step, user.id, step)).meta.changes === 1;
  } else if (recovery && row.confirmed_at && code.length === 12) {
    const hash = await recoveryHash(user.id, code), list = JSON.parse(row.codes) as string[], left = list.filter(c => !sameText(c, hash));
    ok = left.length < list.length && (await run("UPDATE two_factor SET codes = ? WHERE user_id = ? AND codes = ?", JSON.stringify(left), user.id, row.codes)).meta.changes === 1;
    if (ok) await warn("recovery-code", req, user.handle, `${left.length} left`);
  }
  if (!ok) {
    await warn("wrong-code", req, user.handle);
    return "wrong";
  }
  await run("DELETE FROM rate WHERE key LIKE ?", `two-factor:${user.id}%`).catch(() => {});
  return "ok";
}

export type Target = { id: string; handle: string; name: string; avatar: string | null; github_id: string | null; suspended_at: number | null; verified: number };
// The person a change is about, or null when there is nobody, or it is the owner's own account.
export async function manageable(id: string): Promise<Target | null> {
  const t = await first<Target>("SELECT u.id, u.handle, u.name, u.avatar, u.github_id, u.suspended_at, u.verified FROM users u WHERE u.id = ?", id);
  return t && !isOwnerId(await env(), t.github_id) ? t : null;
}

const day = 86400;
const like = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;
export const PAGE = 30;

export type Person = {
  id: string; handle: string; name: string; avatar: string | null; badge: Badge; headline: string; bio: string; location: string; verified: number;
  created_at: number; suspended_at: number | null; suspend_note: string; provider: string; posts: number; projects: number; seen_at: number | null; locked: boolean; badges: string[];
};
export async function listPeople(o: { q?: string; show?: string; page: number }): Promise<Person[]> {
  const where: string[] = [], args: unknown[] = [];
  if (o.q) { where.push("(u.handle LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\')"); args.push(like(o.q), like(o.q)); }
  if (o.show === "verified") where.push("u.verified = 1");
  if (o.show === "suspended") where.push("u.suspended_at IS NOT NULL");
  const rows = await all<Omit<Person, "badges" | "locked"> & { github_id: string | null; badge_ids: string | null }>(
    `SELECT u.id, u.handle, u.name, u.avatar, u.github_id, u.headline, COALESCE(u.bio, '') AS bio, u.location, u.verified, u.created_at, u.suspended_at, u.suspend_note, ${await badgeSql()},
      CASE WHEN u.github_id IS NOT NULL THEN 'GitHub' WHEN u.google_id IS NOT NULL THEN 'Google' ELSE 'Apple' END AS provider,
      (SELECT COUNT(*) FROM posts p WHERE p.owner_id = u.id) AS posts, (SELECT COUNT(*) FROM projects p WHERE p.owner_id = u.id) AS projects,
      (SELECT MAX(seen_at) FROM sessions s WHERE s.user_id = u.id) AS seen_at, (SELECT GROUP_CONCAT(badge_id) FROM user_badges b WHERE b.user_id = u.id) AS badge_ids
     FROM users u ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY u.created_at DESC, u.id LIMIT ${PAGE + 1} OFFSET ${(o.page - 1) * PAGE}`, ...args);
  const e = await env();
  return rows.map(({ github_id, badge_ids, ...r }) => ({ ...r, badges: badge_ids?.split(",") ?? [], locked: isOwnerId(e, github_id) }));
}

export type AdminPost = { id: string; title: string; description: string; tags: string; images: string[]; w: number; h: number; round: number; board_label: string; hidden: number; featured_at: number | null; created_at: number; likes: number; views: number; remixes: number; comments: number; handle: string; name: string; badge: Badge; reports: number };
export async function listAdminPosts(o: { q?: string; show?: string; page: number }): Promise<AdminPost[]> {
  const where: string[] = [], args: unknown[] = [];
  if (o.q) { where.push("(p.id = ? OR p.title LIKE ? ESCAPE '\\' OR u.handle LIKE ? ESCAPE '\\')"); args.push(o.q, like(o.q), like(o.q)); }
  if (o.show === "waiting") where.push("p.hidden = 2");
  if (o.show === "hidden") where.push("p.hidden = 1");
  if (o.show === "featured") where.push("p.featured_at IS NOT NULL");
  if (o.show === "reported") where.push("EXISTS (SELECT 1 FROM reports r WHERE r.post_id = p.id)");
  const rows = await all<Omit<AdminPost, "images"> & { images: string }>(
    `SELECT p.id, p.title, p.description, p.tags, p.images, p.w, p.h, p.round, p.board_label, p.hidden, p.featured_at, p.created_at, p.likes, p.views, p.remixes, p.comments, u.handle, u.name, ${await badgeSql()},
      (SELECT COUNT(*) FROM reports r WHERE r.post_id = p.id) AS reports
     FROM posts p JOIN users u ON u.id = p.owner_id ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY p.created_at DESC, p.id LIMIT ${PAGE + 1} OFFSET ${(o.page - 1) * PAGE}`, ...args);
  return rows.map(r => ({ ...r, images: imagesOf(r) }));
}

// Rows that are waiting for someone, for the numbers beside the menu.
export const waiting = () => first<{ posts: number; reports: number }>("SELECT (SELECT COUNT(*) FROM posts WHERE hidden = 2) AS posts, (SELECT COUNT(DISTINCT post_id) FROM reports) AS reports");

export type Series = { day: string; n: number }[];
const days = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * day * 1000).toISOString().slice(0, 10));

// Everything on the overview, from one trip to the database.
export async function overview() {
  const e = await env(), t = now(), span = days(30), from = span[0], since = Date.parse(from) / 1000;
  const q = (sql: string, ...a: unknown[]) => e.DB.prepare(sql).bind(...a);
  const perDay = (table: string) => q(`SELECT date(created_at, 'unixepoch') AS day, COUNT(*) AS n FROM ${table} WHERE created_at >= ? GROUP BY day`, since);
  const [totals, people, posts, active, counts, faults, newer] = await e.DB.batch<Record<string, number & string>>([
    q(`SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM users WHERE created_at > ?1 - 604800) AS new_users,
        (SELECT COUNT(*) FROM projects) AS projects, (SELECT COUNT(*) FROM posts) AS posts, (SELECT COUNT(*) FROM posts WHERE created_at > ?1 - 604800) AS new_posts,
        (SELECT COUNT(*) FROM comments) AS comments, (SELECT COUNT(*) FROM likes) AS likes, (SELECT COUNT(*) FROM saves) AS saves, (SELECT COUNT(*) FROM follows) AS follows,
        (SELECT COALESCE(SUM(remixes), 0) FROM posts) AS remixes, (SELECT COALESCE(SUM(views), 0) FROM posts) AS views, (SELECT COUNT(*) FROM teams) AS teams,
        (SELECT COUNT(*) FROM ai_connections) AS connections, (SELECT COUNT(*) FROM hire_requests WHERE created_at > ?1 - 2592000) AS hire,
        (SELECT COUNT(DISTINCT user_id) FROM active_days WHERE day > date(?1 - 604800, 'unixepoch')) AS active_week, (SELECT COUNT(DISTINCT user_id) FROM active_days WHERE day > date(?1 - 2592000, 'unixepoch')) AS active_month,
        (SELECT COUNT(*) FROM waitlist) AS waitlist, (SELECT COUNT(*) FROM backups) AS backups,
        (SELECT IFNULL(SUM(bytes), 0) FROM backups) + (SELECT IFNULL(SUM(size), 0) FROM versions WHERE file != '') + (SELECT IFNULL(SUM(size - octet_length(json)), 0) FROM posts) AS files, (SELECT MAX(at) FROM audit WHERE action = 'Downloaded a backup') AS downloaded`, t),
    perDay("users"), perDay("posts"),
    q("SELECT day, COUNT(*) AS n FROM active_days WHERE day >= ? GROUP BY day", from),
    q("SELECT day, name, n FROM counts WHERE day >= ?", from),
    q("SELECT page, kind, place, SUM(n) AS n, SUM(SUM(n)) OVER () AS total FROM browser_errors WHERE day >= ? GROUP BY page, kind, place ORDER BY n DESC LIMIT 8", from),
    // Each day is one row now. Older ones are in "counts".
    q("SELECT t.day, j.key AS name, j.value AS n FROM totals t, json_each(t.n) j WHERE t.day BETWEEN ? AND '9'", from),
  ]);
  const series = (rows: { day: string; n: number }[]): Series => { const m = new Map<string, number>(); for (const r of rows) m.set(r.day, (m.get(r.day) ?? 0) + r.n); return span.map(d => ({ day: d, n: m.get(d) ?? 0 })); };
  const named = (name: string) => ([...counts.results, ...newer.results] as unknown as { day: string; name: string; n: number }[]).filter(r => r.name === name);
  const sum = (name: string) => named(name).reduce((s, r) => s + r.n, 0);
  return {
    totals: totals.results[0] as Record<string, number>,
    database: databaseUse(totals.meta.size_after ?? 0, e.DATABASE_MB),
    // The paid plan has no limits for a day.
    today: (Number(e.DATABASE_MB) || 500) > 500 ? [] : todaysUse((name, d) => named(name).find(r => r.day === d)?.n ?? 0, span),
    files: filesUse(Number(totals.results[0].files), !!e.MEDIA),
    people: series(people.results as never), posts: series(posts.results as never), active: series(active.results as never), visits: series(named("visit")),
    use: { editor: sum("editor"), saved: sum("saved"), published: sum("published"), opened: sum("opened"), "ai-apps": sum("ai-apps") },
    speed: { ms: sum("timed") ? Math.round(sum("ms") / sum("timed")) : null, errors: sum("error"), requests: sum("request"), daily: series(named("error")) },
    faults: faults.results as unknown as { page: string; kind: string; place: string; n: number; total: number }[],
    refused: { blocked: sum("blocked"), limited: sum("limited") },
  };
}

export type AuditLine = { id: number; at: number; actor: string; action: string; target: string; detail: string };
export function listAudit(o: { q?: string; before?: number; limit?: number }) {
  const where: string[] = [], args: unknown[] = [];
  if (o.q) { where.push("(actor LIKE ?1 ESCAPE '\\' OR action LIKE ?1 ESCAPE '\\' OR target LIKE ?1 ESCAPE '\\' OR detail LIKE ?1 ESCAPE '\\')"); args.push(like(o.q)); }
  if (o.before) { where.push(`id < ?${args.length + 1}`); args.push(o.before); }
  return all<AuditLine>(`SELECT id, at, actor, action, target, detail FROM audit ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id DESC LIMIT ${o.limit ?? 51}`, ...args);
}
