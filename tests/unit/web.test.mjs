import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { registerHooks } from "node:module";
import { COPY_BOTS, isBadBot, isForAll, isProbe, madeUp, maxBody, sharedPageKey, tallies, withNonce } from "../../apps/web/src/lib/edge.ts";
import * as access from "../../apps/web/src/lib/access.ts";
import * as announcement from "../../apps/web/src/lib/announcement.ts";
import * as backup from "../../apps/web/src/lib/backup-sql.ts";
import { signInNote } from "../../apps/web/src/lib/format.ts";
import { faults } from "../../apps/web/src/lib/health.ts";
import * as settings from "../../apps/web/src/lib/settings.ts";
import * as twoFactor from "../../apps/web/src/lib/two-factor.ts";
import { appleClaims, appleClientSecret } from "../../apps/web/src/lib/apple.ts";
import { b64url, fromB64url } from "../../apps/web/src/lib/encoding.ts";
import { cleanName } from "../../apps/web/src/lib/profile.ts";

const SITE = "https://epixo.example", { maySignIn } = access;
const visit = (path, headers = {}, method = "GET") => sharedPageKey({ url: SITE + path, method, headers: new Headers({ accept: "text/html", ...headers }) });

test("scanner addresses are refused and real ones are not", () => {
  for (const p of ["/.env", "/.git/config", "/api/.env", "/wp-login.php", "/wp-admin/", "/index.php", "/backup.sql", "/config.yml", "/phpmyadmin/", "/_next/image", "/cdn-cgi/image/w=1/x"]) assert.ok(isProbe(p), p);
  for (const p of ["/", "/editor/", "/u/wp-dev", "/u/solr", "/community/abc123", "/boards/waveshare-3.5", "/.well-known/security.txt", "/api/media/posts/a/1-b.png", "/_next/static/chunks/a.js"]) assert.ok(!isProbe(p), p);
});

test("only publishing may send a large body", () => {
  assert.ok(maxBody("/api/projects/abc/publish") > maxBody("/api/comments"));
  assert.equal(maxBody("/api/projects/abc/publish/x"), maxBody("/"));
});

test("signed-out visitors share public pages", () => {
  assert.equal(visit("/"), SITE + "/");
  assert.equal(visit("/boards/x?utm_source=a"), SITE + "/boards/x");
  assert.equal(visit("/community?sort=new"), SITE + "/community?sort=new");
  assert.equal(visit("/u/kishan", { cookie: "other=1" }), SITE + "/u/kishan");
});

test("made-up address options cannot get past the shared copy", () => {
  assert.equal(visit("/community?x=1&sort=new&y=2"), SITE + "/community?sort=new");
  assert.equal(visit("/community/?tag=a&brand=b"), visit("/community?brand=b&tag=a"));
  assert.equal(visit("/community?q=&page="), SITE + "/community");
  assert.equal(visit("/makers?skill=lvgl&utm=1"), SITE + "/makers?skill=lvgl");
  assert.ok(visit("/community?q=" + "a".repeat(5000)).length < 200);
});

test("scanners and copying crawlers are refused, and everyone else is not", () => {
  for (const a of [...COPY_BOTS.map(b => `Mozilla/5.0 (compatible; ${b}/1.0; +https://example.com)`), "sqlmap/1.8", "Mozilla/5.0 zgrab/0.x", "Nuclei - Open-source"]) assert.ok(isBadBot(a), a);
  for (const a of ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140 Safari/537.36", "Mozilla/5.0 (compatible; Googlebot/2.1)", "Mozilla/5.0 (compatible; bingbot/2.0)", "DuckDuckBot/1.1", "Claude-User/1.0", "ChatGPT-User/1.0", "OAI-SearchBot/1.0", "facebookexternalhit/1.1", "LinkedInBot/1.0", "node", "python-httpx/0.28", "", null]) assert.ok(!isBadBot(a), String(a));
});

test("personal, private and non-page requests are never shared", () => {
  assert.equal(visit("/community", { cookie: "a=1; __Host-epx_session=secret" }), null);
  assert.equal(visit("/community", { cookie: "epx_session=secret" }), null);
  for (const p of ["/dashboard", "/teams/abc", "/settings", "/login?error=failed", "/api/me", "/connect", "/saved", "/notifications", "/s/abc", "/robots.txt", "/?_rsc=1"]) assert.equal(visit(p), null, p);
  assert.equal(visit("/", { rsc: "1" }), null);
  // A project's page holds nothing personal, so everyone shares it. The list of them is still made for each signed-in person.
  for (const h of [{}, { cookie: "epx_session=secret" }]) assert.equal(visit("/community/abc?utm=1", h), SITE + "/community/abc");
  assert.equal(visit("/community", { cookie: "epx_session=secret" }), null);
  assert.equal(visit("/", { accept: "*/*" }), null);
  assert.equal(visit("/", {}, "POST"), null);
});

test("the Apple client secret is a valid ES256 token", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const der = Buffer.from(await crypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64");
  const pem = `-----BEGIN PRIVATE KEY-----\n${der.match(/.{1,64}/g).join("\n")}\n-----END PRIVATE KEY-----\n`;
  for (const key of [pem, pem.replace(/\n/g, "\\n")]) {
    const jwt = await appleClientSecret({ APPLE_CLIENT_ID: "app.epixo.web", APPLE_TEAM_ID: "TEAM123456", APPLE_KEY_ID: "KEY1234567", APPLE_PRIVATE_KEY: key }, 1000);
    const [h, b, s] = jwt.split(".");
    assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pair.publicKey, fromB64url(s), new TextEncoder().encode(`${h}.${b}`)));
    const json = x => JSON.parse(new TextDecoder().decode(fromB64url(x)));
    assert.deepEqual(json(h), { alg: "ES256", kid: "KEY1234567" });
    assert.deepEqual(json(b), { iss: "TEAM123456", iat: 1000, exp: 1300, aud: "https://appleid.apple.com", sub: "app.epixo.web" });
  }
});

test("an Apple identity is accepted only for this site, this sign-in and this moment", () => {
  const good = { iss: "https://appleid.apple.com", aud: "app.epixo.web", nonce: "n1", exp: 2000, sub: "001.abc" };
  const want = { clientId: "app.epixo.web", nonce: "n1", now: 1000 };
  const read = c => appleClaims(`x.${b64url(JSON.stringify(c))}.y`, want);
  assert.deepEqual(read(good), { sub: "001.abc" });
  for (const bad of [{ iss: "https://evil.example" }, { aud: "someone.else" }, { nonce: "n2" }, { nonce: undefined }, { exp: 999 }, { sub: "" }]) assert.equal(read({ ...good, ...bad }), null, JSON.stringify(bad));
  assert.equal(appleClaims("junk", want), null);
});

test("only the site's own inline scripts are allowed to run", () => {
  const read = file => fs.readFileSync(new URL(`../../apps/${file}`, import.meta.url), "utf8");
  const policy = read("web/public/_headers").match(/Content-Security-Policy: (.+)/)[1];
  const rule = policy.match(/script-src ([^;]+)/)[1];
  assert.ok(!/unsafe-inline|unsafe-eval'|\*|https?:/.test(rule.replace("'wasm-unsafe-eval'", "")));
  const site = read("web/src/app/layout.tsx").match(/const boot = "(.*)";/)[1];
  const editor = [...read("editor/index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.equal(editor.length, 2);
  for (const code of [site, ...editor]) assert.ok(rule.includes(`'sha256-${createHash("sha256").update(code).digest("base64")}'`), "update the hash in _headers");
  assert.ok(!/<[^>]+\son\w+=/.test(read("editor/index.html")));
  assert.match(withNonce(policy, "abc"), /script-src 'self' 'nonce-abc' /);
});

test("a name cannot carry its own tick", () => {
  assert.equal(cleanName("Asha \u2705 Rao\uFE0F\u2714"), "Asha Rao");
  assert.equal(cleanName("  \u0915\u094D\u200D\u0937  "), "\u0915\u094D\u200D\u0937");
});

test("only the owner can sign in until sign-in is open", () => {
  const live = { SITE_URL: "https://epixo.example", OWNER_GITHUB_ID: "158418132" };
  for (const SIGN_IN of [undefined, "owner", "admins", "", "yes"]) {
    const e = { ...live, SIGN_IN };
    assert.equal(maySignIn(e, "158418132"), true);
    for (const id of ["1584181320", "1", "", null, undefined]) assert.equal(maySignIn(e, id), false);
  }
  assert.equal(maySignIn({ ...live, SIGN_IN: "open" }, null), true);
  assert.equal(maySignIn({ ...live, SIGN_IN: "open" }, "1", "owner"), false, "the dashboard's choice comes first");
  assert.equal(maySignIn({ ...live, SIGN_IN: "owner" }, "1", "open"), true);
  assert.equal(maySignIn({ ...live, DEV_LOGIN: "1" }, "1"), false, "the test sign-in never opens a live site");
  assert.equal(maySignIn({ ...live, SITE_URL: "http://localhost:8787", DEV_LOGIN: "1" }, "1"), true);
});

test("nobody but the owner in the settings is ever the owner", () => {
  const e = { SITE_URL: "https://epixo.example", OWNER_GITHUB_ID: "158418132" };
  assert.equal(access.isOwnerId(e, "158418132"), true);
  for (const id of ["1584181320", "15841813", "", null, undefined, "158418132 "]) assert.equal(access.isOwnerId(e, id), false);
  for (const bad of [undefined, "", "x", "1,158418132"]) assert.equal(access.isOwnerId({ ...e, OWNER_GITHUB_ID: bad }, bad), false);
});

const keys = { GITHUB_CLIENT_ID: "a", GITHUB_CLIENT_SECRET: "a", GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "a", APPLE_CLIENT_ID: "a", APPLE_TEAM_ID: "a", APPLE_KEY_ID: "a", APPLE_PRIVATE_KEY: "a" };
const site = { SITE_URL: "https://epixo.example", OWNER_GITHUB_ID: "158418132", OWNER_GOOGLE_ID: "1122", SIGN_IN: "owner", ...keys };

test("while accounts are the owner's, Google is offered only when the owner's Google account is named", () => {
  assert.deepEqual(access.offered(site), ["github", "google"]);
  for (const OWNER_GOOGLE_ID of [undefined, "", "someone@example.com"]) assert.deepEqual(access.offered({ ...site, OWNER_GOOGLE_ID }), ["github"]);
  assert.deepEqual(access.offered({ ...site, OWNER_GOOGLE_ID: "" }, "open"), ["github", "google", "apple"]);
  assert.deepEqual(access.offered({ ...site, GOOGLE_CLIENT_SECRET: "" }, "open"), ["github", "apple"]);
  assert.deepEqual(access.linkable(site, "158418132"), ["github", "google"], "Apple cannot open the owner's account");
});

test("the owner's account opens only for the accounts named in the settings", () => {
  const { admit } = access, owner = { github_id: "158418132" }, other = { github_id: "5" };
  assert.equal(admit(site, "github", "158418132", owner), "owner");
  assert.equal(admit(site, "github", "158418132", null), "owner", "the very first sign-in");
  assert.equal(admit(site, "google", "1122", owner), "owner");
  for (const choice of ["owner", "open"]) {
    // Linked in the database, but not named in the settings.
    for (const [p, id] of [["google", "3344"], ["google", ""], ["apple", "1122"], ["apple", "158418132"], ["github", "5"], ["google", "158418132"]]) assert.equal(admit(site, p, id, owner, choice), "refused", `${p} ${id}`);
    assert.equal(admit({ ...site, OWNER_GOOGLE_ID: "" }, "google", "", owner, choice), "refused");
    assert.equal(admit({ ...site, OWNER_GOOGLE_ID: undefined }, "google", "1122", owner, choice), "refused");
    // The owner's Google account opens nothing until it is linked, and never makes a second account.
    for (const account of [null, other]) assert.equal(admit(site, "google", "1122", account, choice), "link-first");
  }
  for (const [p, account] of [["github", other], ["google", other], ["apple", null]]) {
    assert.equal(admit(site, p, "5", account), "closed");
    assert.equal(admit(site, p, "5", account, "open"), "member");
  }
});

test("ways to sign in change only right after signing in, and the owner needs a code too", () => {
  const u = { github_id: "5", owner: false, signed_in_at: 1000, checked_at: 0 }, boss = { github_id: "158418132", owner: true, signed_in_at: 1000, checked_at: 1500 }, ask = (x, now) => access.beforeLinking(site, x, now);
  assert.equal(ask(u, 1600), null);
  assert.equal(ask(u, 1601), "sign-in");
  assert.equal(ask(boss, 1600), null);
  assert.equal(ask({ ...boss, checked_at: 0 }, 1600), "two-factor");
  assert.equal(ask({ ...boss, signed_in_at: 3000, checked_at: 1500 }, 3000), "two-factor", "a code from an hour ago is not enough");
  assert.equal(ask({ ...boss, owner: false }, 1600), "sign-in", "the owner's row without proof of the owner's sign-in");
});

test("every page and address of the dashboard starts with its guard", () => {
  const app = new URL("../../apps/web/src/app/", import.meta.url), files = (dir, name) => fs.readdirSync(new URL(dir, app), { recursive: true }).filter(f => f.endsWith(name)).map(f => dir + f);
  const pages = files("admin/", "page.tsx").concat(files("admin/", "layout.tsx")), routes = files("api/admin/", "route.ts");
  assert.ok(pages.length > 10 && routes.length > 12);
  assert.deepEqual(files("admin/", ".ts").concat(files("admin/", ".tsx")).filter(f => !pages.includes(f)), [], "only pages and layouts belong here");
  for (const f of pages) {
    const body = fs.readFileSync(new URL(f, app), "utf8").split("export default async function ")[1] ?? "";
    // The code screen is for the owner before the code, so it checks for the owner itself.
    const guard = f === "admin/verify/page.tsx" ? /\{\n  const user = await currentUser\(\);\n  if \(!user\?\.owner\) notFound\(\);/ : /\{\n  (const user = )?await adminPage\(\);/;
    assert.match(body, guard, `${f} has no guard on its first line`);
  }
  for (const f of routes) {
    const text = fs.readFileSync(new URL(f, app), "utf8"), parts = text.split(/^export /m).slice(1);
    assert.ok(parts.length > 0, f);
    for (const p of parts) {
      assert.match(p, /^async function (GET|POST|PUT|PATCH|DELETE)\(/, `${f} exports something else`);
      const before = p.slice(0, p.indexOf("await adminGuard(req")), after = p.slice(before.length);
      assert.match(after, /^await adminGuard\(req[^\n]*\);\n  if \(g\.error\) return g\.error;/, `${f}: ${p.slice(0, 30)} has no guard`);
      assert.ok(!/\b(first|all|run|batch|audited|env|settings)\(/.test(before), `${f} does something before its guard`);
    }
  }
});

test("a stranger at a dashboard address is answered from a made-up one", () => {
  for (const p of ["/admin", "/admin/people", "/%61dmin/x"]) assert.equal(madeUp(p), "/none");
  for (const p of ["/api/admin", "/api/admin/settings", "/api/%61dmin/audit"]) assert.equal(madeUp(p), "/api/none");
  for (const p of ["/", "/administer", "/u/admin", "/api/me", "/api/administer", "/%"]) assert.equal(madeUp(p), null);
});

test("a proof opens only with the site's key and its own words", async () => {
  const { mark } = twoFactor, given = await mark("key-one", "owner s1 u1 5");
  assert.equal(given, await mark("key-one", "owner s1 u1 5"));
  assert.match(given, /^[0-9a-f]{64}$/);
  for (const [k, t] of [["key-two", "owner s1 u1 5"], ["key-one", "owner s2 u1 5"], ["key-one", "checked s1 u1 5"]]) assert.notEqual(await mark(k, t), given);
  assert.ok(!twoFactor.sameText("", given));
});

test("a sign-in notice names the browser and the country", () => {
  const note = (agent, country) => signInNote(new Headers({ "user-agent": agent, ...(country && { "cf-ipcountry": country }) }));
  assert.equal(note("Mozilla/5.0 (Windows NT 10.0) Chrome/149.0 Safari/537.36", "IN"), "Chrome on Windows, India");
  assert.equal(note("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Safari/604.1", "NO"), "Safari on iPhone, Norway");
  for (const c of [undefined, "XX", "T1", "nowhere"]) assert.equal(note("", c), "Browser, country not known");
});

test("the admins table refuses every row", async () => {
  const { DatabaseSync } = await import("node:sqlite"), db = new DatabaseSync(":memory:"), folder = new URL("../../apps/web/migrations/", import.meta.url);
  for (const f of fs.readdirSync(folder).filter(f => f.endsWith(".sql")).sort()) db.exec(fs.readFileSync(new URL(f, folder), "utf8"));
  db.exec("INSERT INTO users (id, handle, name, created_at) VALUES ('u', 'u', 'U', 1)");
  for (const how of ["INSERT", "INSERT OR IGNORE", "INSERT OR REPLACE"]) assert.throws(() => db.exec(`${how} INTO admins (user_id, permissions, created_at) VALUES ('u', 'people', 1)`), /one owner/);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM admins").get().n, 0);
});

test("two-factor codes match the published examples and work once", async () => {
  // RFC 6238, appendix B, shortened to six digits.
  const secret = twoFactor.base32(new TextEncoder().encode("12345678901234567890"));
  assert.equal(secret, "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  for (const [t, code] of [[59, "287082"], [1111111109, "081804"], [1111111111, "050471"], [1234567890, "005924"], [2000000000, "279037"], [20000000000, "353130"]]) assert.equal(await twoFactor.codeAt(secret, Math.floor(t / 30)), code);
  const step = await twoFactor.checkCode(secret, "005924", 1234567890);
  assert.equal(step, 41152263);
  assert.equal(await twoFactor.checkCode(secret, "005924", 1234567890 + 29), step);
  assert.equal(await twoFactor.checkCode(secret, "005924", 1234567890 + 90), null);
  assert.equal(await twoFactor.checkCode(secret, "005924", 1234567890, step), null, "a used code is refused");
  assert.deepEqual(twoFactor.fromBase32(twoFactor.newSecret()).length, 20);
});

test("sealed data opens only with its own key and purpose", async () => {
  const data = new TextEncoder().encode("secret"), box = await twoFactor.seal(data, "key-one", "two-factor a");
  assert.deepEqual(await twoFactor.unseal(box, "key-one", "two-factor a"), data);
  assert.equal(await twoFactor.unseal(box, "key-two", "two-factor a"), null);
  assert.equal(await twoFactor.unseal(box, "key-one", "two-factor b"), null);
  box[20] ^= 1;
  assert.equal(await twoFactor.unseal(box, "key-one", "two-factor a"), null);
});

test("a backup puts back long text and quotes exactly, even when run twice", async () => {
  const { DatabaseSync } = await import("node:sqlite"), db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE projects (id TEXT PRIMARY KEY, name TEXT, json TEXT, n INTEGER, gone TEXT)");
  const row = { id: "p'1", name: "It's; DROP TABLE projects; --", json: "\u{1F525}'\n".repeat(25_000), n: 3, gone: null }, sql = backup.rowSql("projects", row);
  assert.ok(sql.split(/;\n(?=UPDATE|INSERT)/).every(s => Buffer.byteLength(s) < 100_000), "every statement fits the database limit");
  for (let i = 0; i < 2; i++) {
    db.exec(sql);
    assert.deepEqual({ ...db.prepare("SELECT * FROM projects").get() }, row);
  }
});

test("site settings fall back safely and refuse anything odd", () => {
  const s = settings.readSettings([{ key: "approve", value: "true" }, { key: "comments", value: "\"no\"" }, { key: "teams", value: "-5" }, { key: "owner", value: "\"me\"" }, { key: "sign_in", value: "{broken" }]);
  assert.equal(s.approve, true);
  assert.equal(s.comments, true);
  assert.equal(s.teams, true);
  assert.equal(s.sign_in, "");
  assert.ok(!("owner" in s));
  assert.ok(!settings.SettingsPatch.safeParse({ owner: "me" }).success);
  for (const sign_in of ["everyone", "admins"]) assert.ok(!settings.SettingsPatch.safeParse({ sign_in }).success);
  // What "owner" was called at first still means only the owner.
  assert.equal(settings.readSettings([{ key: "sign_in", value: "\"admins\"" }]).sign_in, "owner");
});

test("an announcement can only link to this site or a safe address", () => {
  const ok = link => announcement.AnnouncementBody.safeParse({ body: "Hello there", link }).success;
  for (const l of ["", "/templates", "https://example.com/a?b=1"]) assert.ok(ok(l), l);
  for (const l of ["javascript:alert(1)", "//evil.example", "/\\evil.example", "http://example.com", "https://a\"onmouseover=x", "data:text/html,x"]) assert.ok(!ok(l), l);
});

test("activity is counted without saying who did it", () => {
  assert.deepEqual(tallies("GET", "/community", 200, "text/html; charset=utf-8"), ["request", "visit"]);
  assert.deepEqual(tallies("GET", "/admin/people", 200, "text/html"), ["request"]);
  assert.deepEqual(tallies("GET", "/api/me", 200, "application/json", "https://epixo.example/editor/?open=1"), ["request", "editor"]);
  assert.deepEqual(tallies("POST", "/api/projects/x/publish", 200, "application/json"), ["request", "published"]);
  assert.deepEqual(tallies("POST", "/api/comments", 500, "application/json"), ["request", "error"]);
});

test("the health check notices a missing table, a missing migration and an old backup", async () => {
  const { DatabaseSync } = await import("node:sqlite"), folder = new URL("../../apps/web/migrations/", import.meta.url), files = fs.readdirSync(folder).filter(f => f.endsWith(".sql")).sort(), now = 1_800_000_000;
  const site = (applied, backup, opened = now - 3600) => {
    const db = new DatabaseSync(":memory:");
    db.exec("CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY, name TEXT)");
    for (const f of applied) db.exec(fs.readFileSync(new URL(f, folder), "utf8")), db.prepare("INSERT INTO d1_migrations (name) VALUES (?)").run(f);
    if (backup) db.prepare("INSERT INTO backups (id, at, parts, bytes, rows, made_by) VALUES ('a', ?, 1, 1, 1, '')").run(backup);
    if (applied === files) db.prepare("UPDATE backups SET opened_at = ?").run(opened);
    return { db, check: (hasKey = true) => faults(async (sql, ...args) => db.prepare(sql).get(...args) ?? null, files.at(-1), now, hasKey) };
  };
  const well = site(files, now - 25 * 3600);
  assert.deepEqual(await well.check(), []);
  assert.deepEqual(await well.check(false), ["DATA_KEY is missing or shorter than 32 characters"]);
  assert.deepEqual(await site(files, now - 27 * 3600).check(), ["no recent backup"]);
  assert.deepEqual(await site(files).check(), ["no recent backup"]);
  assert.deepEqual(await site(files, now - 25 * 3600, now - 7 * 3600).check(), [], "opening it every six hours is enough");
  assert.deepEqual(await site(files, now - 25 * 3600, now - 10 * 3600).check(), ["the newest backup could not be opened"]);
  // Without the newest migration, either its name or something it adds is missing.
  assert.match((await site(files.slice(0, -1), now).check())[0], /is not applied|did not answer/);
  for (const t of ["posts", "projects", "users", "backups"]) {
    const s = site(files, now);
    s.db.exec(`PRAGMA foreign_keys = OFF; DROP TABLE ${t}`);
    assert.match((await s.check())[0], /did not answer/, t);
  }
});

test("only DATA_KEY locks two-factor and backups, never the GitHub secret", () => {
  const key = "k".repeat(32), { masterKey } = twoFactor;
  assert.equal(masterKey({ DATA_KEY: key, GITHUB_CLIENT_SECRET: "g".repeat(40) }), key);
  for (const DATA_KEY of [undefined, "", "k".repeat(31)]) assert.equal(masterKey({ DATA_KEY, GITHUB_CLIENT_SECRET: "g".repeat(40) }), null);
});

test("a backup opens with its own key only, and is listed only once it does", async () => {
  registerHooks({ resolve: (name, from, next) => next(/^\.\/[a-z-]+$/.test(name) && from.parentURL?.includes("/apps/web/src/lib/") ? name + ".ts" : name, from) });
  const { makeBackup, readBackup, dailyBackup } = await import("../../apps/web/src/lib/backup.ts"), { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(":memory:"), folder = new URL("../../apps/web/migrations/", import.meta.url), kept = new Map();
  for (const f of fs.readdirSync(folder).filter(f => f.endsWith(".sql")).sort()) db.exec(fs.readFileSync(new URL(f, folder), "utf8"));
  db.exec("INSERT INTO users (id, handle, name, created_at) VALUES ('u', 'asha', 'Asha', 1)");
  const bind = (sql, ...a) => ({ bind: (...b) => bind(sql, ...b), all: async () => ({ results: db.prepare(sql).all(...a) }), first: async () => db.prepare(sql).get(...a) ?? null, run: async () => db.prepare(sql).run(...a) });
  const store = { put: async (k, v) => void kept.set(k, v), get: async k => kept.get(k)?.slice().buffer ?? null, delete: async k => void kept.delete(k) };
  const e = { DB: { prepare: sql => bind(sql) }, MEDIA_KV: store, DATA_KEY: "a".repeat(64), GITHUB_CLIENT_SECRET: "g".repeat(40) }, listed = () => db.prepare("SELECT COUNT(*) AS n FROM backups").get().n;
  const b = await makeBackup(e, "");
  assert.match(new TextDecoder().decode(await readBackup(e, b.id, 0)), /'asha'/);
  assert.equal(await readBackup({ ...e, DATA_KEY: "b".repeat(64) }, b.id, 0), null);
  assert.equal(await readBackup({ ...e, DATA_KEY: undefined }, b.id, 0), null);
  await assert.rejects(makeBackup({ ...e, DATA_KEY: undefined }, ""), /need a key/);
  await assert.rejects(makeBackup({ ...e, MEDIA_KV: { ...store, get: async () => null } }, ""), /cannot be opened/);
  assert.equal(listed(), 1, "a backup that does not open is listed");
  db.exec("DELETE FROM backups");
  await dailyBackup({ ...e, DATA_KEY: undefined });
  assert.equal(listed(), 0);
  await dailyBackup(e);
  assert.equal(listed(), 1);
});

test("a question is asked again only when that is safe and can help", async () => {
  const { again } = await import("../../apps/web/src/lib/again.ts"), tries = async (sql, message, works = 9) => { let n = 0; const r = await again(sql, async () => { if (++n < works) throw new Error(message); return "answer"; }).catch(e => e.message); return [n, r]; };
  assert.deepEqual(await tries("SELECT 1", "D1_ERROR: Network connection lost.", 3), [3, "answer"]);
  assert.deepEqual(await tries("SELECT 1", "D1_ERROR: Network connection lost."), [3, "D1_ERROR: Network connection lost."]);
  for (const sql of ["INSERT INTO rate VALUES (1) RETURNING count", "UPDATE users SET bio = ''", "WITH x AS (SELECT 1) DELETE FROM posts"]) assert.equal((await tries(sql, "Network connection lost"))[0], 1, sql);
  for (const e of ["no such table: posts", "D1 DB is overloaded", "exceeded D1's free tier daily row read limit"]) assert.equal((await tries("SELECT 1", e))[0], 1, e);
});

test("the database warns at half and at 80%, for the plan in use", async () => {
  const { copyIsOld, databaseUse, filesUse } = await import("../../apps/web/src/lib/growth.ts");
  assert.deepEqual(databaseUse(4_239_360, "500"), { part: 0, text: "4.2 MB of 500 MB", warn: null });
  assert.equal(databaseUse(249e6, "500").warn, null);
  assert.match(databaseUse(250e6, "500").warn, /half full/);
  assert.match(databaseUse(400e6, undefined).warn, /80%/);
  assert.equal(databaseUse(4e9, "10000").warn, null);
  assert.equal(databaseUse(8.1e9, "10000").text, "8.1 GB of 10 GB");
  assert.deepEqual(filesUse(4e6, true), { part: 0, text: "4.0 MB of 10 GB", warn: null });
  assert.match(filesUse(5e9, true).warn, /half full.*charges/);
  assert.match(filesUse(8e8, false).warn, /80%.*Switch on R2/);
  const day = 86400, now = 1000 * day;
  assert.deepEqual([copyIsOld(null, 0, now), copyIsOld(null, 1, now), copyIsOld(now - 29 * day, 9, now), copyIsOld(now - 31 * day, 9, now)], [false, true, false, true]);
});

test("a visitor without a session goes to sign in before their own pages are made", async () => {
  const { signInFirst } = await import("../../apps/web/src/lib/edge.ts"), ask = (path, headers = {}, method = "GET") => signInFirst({ method, headers: new Headers(headers) }, path);
  assert.equal(ask("/dashboard"), "/login?next=/dashboard");
  assert.equal(ask("/settings/"), "/login?next=/settings");
  for (const [p, h, m] of [["/dashboard", { cookie: "epx_session=abc" }], ["/dashboard", { rsc: "1" }], ["/dashboard", {}, "POST"], ["/community"], ["/admin"], ["/dashboard/x"]]) assert.equal(ask(p, h, m), null, p);
});

test("the cookie that says someone is signed in only ever saves a question", async () => {
  const { keyOf, needsHint } = await import("../../apps/web/src/lib/edge.ts"), h = cookie => new Headers(cookie ? { cookie } : {}), long = "a".repeat(40);
  assert.deepEqual([needsHint(h("")), needsHint(h(`epx_session=${long}`)), needsHint(h(`epx_session=${long}; epx_in=1`))], [false, true, false]);
  assert.equal(keyOf(h("epx_in=1"), "/"), null);
  assert.equal(keyOf(h("epx_session=short"), "/"), null);
  assert.deepEqual(keyOf(h(`a=1; __Host-epx_session=${long}`), "/"), { kind: "session", token: long });
  assert.deepEqual(keyOf(new Headers({ authorization: "Bearer epx_1" }), "/api/mcp"), { kind: "app", token: "epx_1" });
  assert.deepEqual(keyOf(h(`epx_session=${long}`), "/api/mcp/epx_2"), { kind: "app", token: "epx_2" });
  // Nothing on the server may read it, except to see that it is missing.
  const lib = new URL("../../apps/web/src/", import.meta.url), users = fs.readdirSync(lib, { recursive: true }).filter(f => /\.tsx?$/.test(f) && /\bHINT\b|epx_in/.test(fs.readFileSync(new URL(f, lib), "utf8"))).sort();
  assert.deepEqual(users, ["components/use-me.ts", "lib/edge.ts", "lib/server.ts"]);
  assert.equal(fs.readFileSync(new URL("lib/server.ts", lib), "utf8").match(/HINT/g).length, 3);
});

test("every design has its small pictures, and only a project's own screens count as screens", async () => {
  const { imagesOf, firstStill, srcSetOf, thumbOf } = await import("../../apps/web/src/lib/pictures-of.ts"), dir = new URL("../../apps/web/public/designs/", import.meta.url);
  for (const group of ["motion", "screens"]) for (const f of fs.readdirSync(new URL(group, dir)).filter(f => f.endsWith(".png"))) for (const size of [640, 960]) {
    const still = new URL(`${size}/${group}/${f.replace(/png$/, "webp")}`, dir);
    assert.ok(fs.existsSync(still), `${still.pathname} is missing: run node scripts/make-stills.mjs in apps/web`);
    assert.ok(fs.statSync(still).size < 90_000, `${still.pathname} is large`);
  }
  const p = { images: JSON.stringify(["posts/a/1-abc.png", "posts/a/2-abc.png", "posts/a/small-abc.webp"]) }, old = { images: '["posts/a/1-abc.png"]' }, ours = { images: '["/designs/motion/home-1.png"]' };
  assert.deepEqual(imagesOf(p), ["/api/media/posts/a/1-abc.png", "/api/media/posts/a/2-abc.png"]);
  assert.equal(thumbOf(p), "/api/media/posts/a/small-abc.webp");
  assert.equal(srcSetOf(firstStill(p), 320, 480), "/api/media/posts/a/small-abc.webp 427w, /api/media/posts/a/1-abc.png 853w");
  assert.equal(thumbOf(old), "/api/media/posts/a/1-abc.png");
  assert.equal(srcSetOf(firstStill(old), 1, 1), undefined);
  assert.equal(thumbOf(ours), "/designs/640/motion/home-1.webp");
  assert.equal(firstStill({ images: "broken" }), null);
});

test("pages that people who are signed in share with everyone never ask who is looking", () => {
  const app = new URL("../../apps/web/src/app/", import.meta.url), pages = fs.readdirSync(app, { recursive: true }).filter(f => /(^|\/)page\.tsx$/.test(f.replaceAll("\\", "/")));
  const shared = pages.filter(f => isForAll("/" + f.replace(/\/?page\.tsx$/, "").replace(/\[\w+\]/, "ab-1.5")));
  assert.deepEqual(shared.sort(), ["boards/[id]/page.tsx", "boards/page.tsx", "docs/[slug]/page.tsx", "docs/page.tsx", "library/page.tsx", "page.tsx", "pricing/page.tsx", "privacy/page.tsx", "templates/page.tsx", "terms/page.tsx"]);
  for (const f of [...shared, "layout.tsx"]) assert.doesNotMatch(fs.readFileSync(new URL(f, app), "utf8"), /currentUser|cookies|headers\(|lib\/server|lib\/admin/, f);
  const cookie = "epx_session=" + "a".repeat(40);
  for (const p of ["/", "/docs/ai", "/boards/x-1"]) assert.equal(visit(p, { cookie }), SITE + p);
  for (const p of ["/community", "/makers", "/u/ann", "/dashboard", "/admin", "/docs/a/b"]) assert.equal(visit(p, { cookie }), null, p);
});
