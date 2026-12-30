// Tries to get into the owner's dashboard in every way that should fail, and checks that strangers see no sign of it.
// Usage: node tests/e2e/attack.mjs   (needs the local build with settings from tests/e2e/vars.mjs)
import fs from "node:fs";
import { BASE, WEB, browser, check, code, expect, finish, person, protect, sql, step } from "./kit.mjs";

// Every address of the dashboard, read from the files, so a new one is tried without being listed here.
const addresses = (dir, file) => fs.readdirSync(`${WEB}src/app/${dir}`, { recursive: true }).filter(f => f.endsWith(file)).map(f => `/${dir}/${f}`.replace(/\/\([^)]+\)/, "").replace(`/${file}`, "").replace(/\[[^\]]+\]/g, "x"));
const PAGES = addresses("admin", "page.tsx"), ROUTES = addresses("api/admin", "route.ts");
const METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

const boss = await person("boss"), member = await person("client"), captain = await person("owner"), banned = await person("guest"), visitor = await person();
await captain.call("POST", "/api/teams", { name: "Captain's team" });
sql(`UPDATE users SET suspended_at = 1 WHERE id = '${banned.me.id}'; DELETE FROM two_factor`);
const people = { visitor, member, "suspended person": banned, "team owner": captain };

// Everything a stranger can see in an answer, without the parts that differ for every request.
const seen = r => JSON.stringify([r.status, r.text.replace(/nonce="?[a-f0-9]{32}"?/g, "").replace(/\\"nonce\\":\\"[a-f0-9]{32}\\"/g, ""), Object.entries(r.headers).filter(([k]) => !/^(date|content-length)$/.test(k)).map(([k, v]) => [k, v.replace(/nonce-[a-f0-9]{32}/, "")]).sort()]);
// Each batch comes from its own address, so the limit on requests from one address does not hide an answer.
let n = 0;
const from = () => ({ "cf-connecting-ip": `198.51.100.${(n++ >> 5) + 1}` });

await step(`strangers get the answer of a made-up address at all ${PAGES.length + ROUTES.length} dashboard addresses, for every method`, async () => {
  expect(PAGES.length >= 10 && ROUTES.length >= 13, `only ${PAGES.length} pages and ${ROUTES.length} routes were found`);
  for (const [who, p] of Object.entries(people)) for (const m of METHODS) {
    const none = { page: seen(await p.call(m, "/nothing-here", undefined, from())), route: seen(await p.call(m, "/api/nothing-here", undefined, from())) };
    expect(Object.values(none).every(a => JSON.parse(a)[0] === (m === "OPTIONS" ? 405 : 404)), `a made-up address answered ${m} with ${none.page.slice(0, 5)}`);
    const got = await Promise.all([...PAGES.map(a => ["page", a]), ...ROUTES.map(a => ["route", a]), ["page", "/admin/made-up"], ["page", "/%61dmin"], ["route", "/api/admin"], ["route", "/api/admin/admins/x"]].map(async ([kind, a]) => [a, seen(await p.call(m, a, undefined, from())) === none[kind]]));
    const odd = got.filter(g => !g[1]).map(g => g[0]);
    expect(!odd.length, `${m} as a ${who} differs at ${odd.join(", ")}`);
  }
});

await step("nothing else mentions it to a stranger", async () => {
  expect(!/admin/i.test((await visitor.call("GET", "/robots.txt")).text), "robots.txt names it");
  expect(!/admin/i.test((await visitor.call("GET", "/sitemap.xml")).text), "the sitemap names it");
  for (const p of [visitor, member, captain]) expect(!/staff|admin"|extra|permissions/.test((await p.call("GET", "/api/me")).text), "/api/me names it");
  await member.page.goto(BASE + "/", { waitUntil: "networkidle" });
  await member.page.click("[aria-label='Your account']");
  await member.page.waitForSelector("[role=menuitem]:has-text('Settings')");
  expect(!(await member.page.isVisible("[role=menuitem]:has-text('Admin')")), "the menu shows it");
  await boss.page.goto(BASE + "/", { waitUntil: "networkidle" });
  await boss.page.click("[aria-label='Your account']");
  expect(await boss.page.isVisible("[role=menuitem]:has-text('Admin')"), "the owner's own menu does not show it");
});

const inside = async p => { const r = await p.call("GET", "/api/admin/audit", undefined, from()); return r.status === 200 || r.status === 401 || !!(await p.call("GET", "/api/me")).j.extra; };

await step("sending a role, a number or permissions to any address changes nothing", async () => {
  const extra = { role: "owner", owner: true, staff: true, admin: true, extra: ["/admin", "Admin"], github_id: "158418132", google_id: "100000000000000000001", permissions: "people,projects", verified: 1, checked_at: 9999999999, owner_mark: "x" };
  const before = sql(`SELECT * FROM users WHERE id = '${member.me.id}'`)[0];
  const open = fs.readdirSync(`${WEB}src/app/api`, { recursive: true }).filter(f => f.endsWith("route.ts") && !/^(admin|auth\/logout|me\/route|me\/avatar)/.test(f)).map(f => "/api/" + f.replace("/route.ts", "").replace(/\[[^\]]+\]/g, "x"));
  await member.call("PATCH", "/api/me", { name: member.me.name, ...extra });
  for (const a of open) for (const m of ["POST", "PATCH", "PUT"]) { const r = await member.call(m, a, extra, from()); expect(r.status < 500 || r.status === 503, `${m} ${a} broke with ${r.status}`); }
  const after = sql(`SELECT * FROM users WHERE id = '${member.me.id}'`)[0];
  for (const k of ["role", "github_id", "google_id", "verified", "plan"]) expect(before[k] === after[k], `${k} changed`);
  expect(!(await inside(member)), "they got in");
});

await step("the handles nextbuilder and admin cannot be taken, and would give nothing", async () => {
  for (const handle of ["nextbuilder", "admin", "NextBuilder"]) expect((await member.call("PATCH", "/api/me", { handle })).status === 400, `${handle} was given out`);
  sql(`UPDATE users SET handle = 'admin' WHERE id = '${member.me.id}'`);
  expect(!(await inside(member)), "the handle opened something");
  sql(`UPDATE users SET handle = '${member.me.handle}' WHERE id = '${member.me.id}'`);
});

const key = await protect(boss);
await step("a code works once, even when two browsers send it at the same moment", async () => {
  const other = await person("boss"), c = await code(key.secret);
  const both = await Promise.all([boss, other].map(p => p.call("POST", "/api/admin/two-factor", { step: "check", code: c })));
  expect(both.map(r => r.status).sort().join() === "200,400", `they answered ${both.map(r => r.status)}`);
  expect((await other.call("POST", "/api/admin/two-factor", { step: "check", code: c })).status === 400, "it worked again");
  await other.ctx.close();
});

const stolen = await person("boss");
await step("a stolen or old session opens nothing without a code", async () => {
  expect((await check(boss, key)) === 200, "the owner's code was refused");
  for (const a of ROUTES) for (const m of ["GET", "POST", "PATCH", "DELETE"]) {
    if (a.endsWith("two-factor")) continue;
    const r = await stolen.call(m, a, undefined, from());
    expect(r.status === 401 || (r.status === 404 && !r.headers["content-type"].includes("json")), `${m} ${a} answered ${r.status}`);
  }
  expect((await stolen.call("DELETE", "/api/admin/two-factor")).status === 401, "it could turn two-factor off");
  expect((await stolen.call("POST", "/api/admin/two-factor", { step: "codes" })).status === 401, "it could make recovery codes");
  expect((await stolen.call("POST", "/api/me/sign-in/google")).status === 401, "it could link another account");
  expect((await stolen.call("GET", "/admin/people")).status === 307, "a page opened");
});

await step("a request from another website is refused, for the owner too", async () => {
  for (const o of ["https://evil.example", "null", "http://localhost:8788"]) for (const a of ["/api/admin/settings", "/api/admin/backups", "/api/me/sign-in/google", "/api/auth/logout?others=1"]) {
    const r = await boss.call(a.endsWith("settings") ? "PATCH" : "POST", a, { read_only: true }, { origin: o });
    expect(r.status === 403, `${a} from ${o} answered ${r.status}`);
  }
});

await step("a row in the admins table is refused, and gives nothing if it gets there", async () => {
  let refused = false;
  try { sql(`INSERT INTO admins (user_id, permissions, created_at) VALUES ('${member.me.id}', 'people', 1)`); } catch { refused = true; }
  expect(refused, "the database accepted it");
  const trigger = sql("SELECT sql FROM sqlite_master WHERE name = 'admins_closed'")[0].sql;
  sql(`DROP TRIGGER admins_closed; INSERT INTO admins (user_id, permissions, created_at) VALUES ('${member.me.id}', 'monitor,projects,people,badges,announcements,owner', 1)`);
  const none = seen(await member.call("GET", "/api/nothing-here", undefined, from())), got = await inside(member), same = seen(await member.call("GET", "/api/admin/audit", undefined, from())) === none;
  const badge = (await member.call("GET", "/api/me")).j.user.badge;
  sql(`DELETE FROM admins; ${trigger}`);
  expect(!got && same, "it opened the dashboard");
  expect(badge !== "admin", "it gave them the owner's tick");
});

await step("changing the database cannot make someone the owner, or skip a code", async () => {
  const row = id => sql(`SELECT s.* FROM sessions s WHERE user_id = '${id}' ORDER BY checked_at DESC, created_at DESC LIMIT 1`)[0], mine = row(boss.me.id), theirs = row(member.me.id);
  // A code marked as passed by hand.
  sql(`UPDATE sessions SET checked_at = ${Math.floor(Date.now() / 1000)}, checked_mark = '${mine.checked_mark}' WHERE user_id = '${boss.me.id}' AND id != '${mine.id}'`);
  expect((await stolen.call("GET", "/api/admin/audit")).status === 401, "a code could be marked as passed");
  // The owner's session given to someone else, with its proof.
  sql(`UPDATE sessions SET owner_mark = '${mine.owner_mark}', checked_mark = '${mine.checked_mark}', checked_at = ${mine.checked_at}, created_at = ${mine.created_at} WHERE id = '${theirs.id}'`);
  expect(!(await inside(member)), "a copied proof worked");
  sql(`UPDATE sessions SET user_id = '${boss.me.id}' WHERE id = '${theirs.id}'`);
  expect(!(await inside(member)), "a session moved to the owner opened the dashboard");
  sql(`UPDATE sessions SET user_id = '${member.me.id}' WHERE id = '${theirs.id}'`);
  // The owner's number given to someone else's account.
  sql(`UPDATE users SET github_id = 'moved' WHERE id = '${boss.me.id}'; UPDATE users SET github_id = '158418132', role = 'owner' WHERE id = '${member.me.id}'`);
  const got = await inside(member);
  sql(`UPDATE users SET github_id = 'dev-client', role = 'user' WHERE id = '${member.me.id}'; UPDATE users SET github_id = '158418132' WHERE id = '${boss.me.id}'`);
  expect(!got, "an account given the owner's number opened the dashboard");
  // A recovery code written in by hand.
  const planted = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${boss.me.id}:aaaaaaaaaaaa`)))].map(x => x.toString(16).padStart(2, "0")).join("");
  sql(`UPDATE two_factor SET codes = '["${planted}"]'`);
  expect((await stolen.call("POST", "/api/admin/two-factor", { step: "check", code: "aaaa-aaaa-aaaa" })).status === 400, "a planted recovery code worked");
  expect(await inside(boss), "the owner was locked out");
});

await step("guessing codes locks after ten tries", async () => {
  sql("DELETE FROM rate");
  const tries = [];
  for (let i = 0; i < 12; i++) tries.push((await stolen.call("POST", "/api/admin/two-factor", { step: "check", code: String(100000 + i) })).status);
  expect(tries.filter(s => s === 429).length >= 2 && !tries.includes(200), `they answered ${tries}`);
});

// Leaves the local database ready for another run.
sql(`UPDATE users SET suspended_at = NULL WHERE id = '${banned.me.id}'; DELETE FROM two_factor; DELETE FROM rate; DELETE FROM sessions WHERE user_id IN ('${boss.me.id}', '${member.me.id}'); DELETE FROM teams WHERE name = 'Captain''s team'`);
await finish("attack");
