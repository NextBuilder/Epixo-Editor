import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { COPY_BOTS, isBadBot, isProbe, maxBody, sharedPageKey, tallies, withNonce } from "../../apps/web/src/lib/edge.ts";
import * as access from "../../apps/web/src/lib/access.ts";
import * as announcement from "../../apps/web/src/lib/announcement.ts";
import * as backup from "../../apps/web/src/lib/backup-sql.ts";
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
  assert.equal(visit("/", { cookie: "a=1; __Host-epx_session=secret" }), null);
  assert.equal(visit("/", { cookie: "epx_session=secret" }), null);
  for (const p of ["/dashboard", "/teams/abc", "/settings", "/login?error=failed", "/api/me", "/connect", "/saved", "/notifications", "/community/abc", "/robots.txt", "/?_rsc=1"]) assert.equal(visit(p), null, p);
  assert.equal(visit("/", { rsc: "1" }), null);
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
  assert.equal(editor.length, 1);
  for (const code of [site, ...editor]) assert.ok(rule.includes(`'sha256-${createHash("sha256").update(code).digest("base64")}'`), "update the hash in _headers");
  assert.ok(!/<[^>]+\son\w+=/.test(read("editor/index.html")));
  assert.match(withNonce(policy, "abc"), /script-src 'self' 'nonce-abc' /);
});

test("a name cannot carry its own tick", () => {
  assert.equal(cleanName("Asha \u2705 Rao\uFE0F\u2714"), "Asha Rao");
  assert.equal(cleanName("  \u0915\u094D\u200D\u0937  "), "\u0915\u094D\u200D\u0937");
});

test("only the owner and admins can sign in until sign-in is open", () => {
  const live = { SITE_URL: "https://epixo.example", OWNER_GITHUB_ID: "158418132" };
  for (const SIGN_IN of [undefined, "admins", "", "yes"]) {
    const e = { ...live, SIGN_IN };
    assert.equal(maySignIn(e, "158418132"), true);
    for (const id of ["1584181320", "1", "", null, undefined]) assert.equal(maySignIn(e, id), false);
  }
  assert.equal(maySignIn(live, "1", { admin: true }), true);
  assert.equal(maySignIn({ ...live, SIGN_IN: "open" }, null), true);
  assert.equal(maySignIn({ ...live, SIGN_IN: "open" }, "1", { choice: "admins" }), false, "the dashboard's choice comes first");
  assert.equal(maySignIn({ ...live, SIGN_IN: "admins" }, "1", { choice: "open" }), true);
  assert.equal(maySignIn({ ...live, DEV_LOGIN: "1" }, "1"), false, "the test sign-in never opens a live site");
  assert.equal(maySignIn({ ...live, SITE_URL: "http://localhost:8787", DEV_LOGIN: "1" }, "1"), true);
});

test("nobody but the owner in the settings is ever the owner", () => {
  const e = { SITE_URL: "https://epixo.example", OWNER_GITHUB_ID: "158418132" };
  assert.equal(access.isOwnerId(e, "158418132"), true);
  for (const id of ["1584181320", "15841813", "", null, undefined, "158418132 "]) assert.equal(access.isOwnerId(e, id), false);
  for (const bad of [undefined, "", "x", "1,158418132"]) assert.equal(access.isOwnerId({ ...e, OWNER_GITHUB_ID: bad }, bad), false);
});

test("admins can do what they were given and nothing else", () => {
  const { allows, mayManage, readPermissions } = access, owner = { owner: true, permissions: [] }, mod = { owner: false, permissions: ["projects"] };
  for (const need of ["owner", "monitor", "projects", "people", "badges", "announcements"]) {
    assert.equal(allows(owner, need), true);
    assert.equal(allows(mod, need), need === "projects");
    assert.equal(allows(null, need), false);
  }
  // Text in the database that looks like more power means nothing.
  assert.deepEqual(readPermissions("owner,projects,root,*"), ["projects"]);
  assert.equal(mayManage(owner, { owner: true, admin: false }), false);
  assert.equal(mayManage(owner, { owner: false, admin: true }), true);
  assert.equal(mayManage(mod, { owner: false, admin: true }), false);
  assert.equal(mayManage(mod, { owner: true, admin: false }), false);
  assert.equal(mayManage(mod, { owner: false, admin: false }), true);
  assert.equal(mayManage(null, { owner: false, admin: false }), false);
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
  assert.ok(!settings.SettingsPatch.safeParse({ sign_in: "everyone" }).success);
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
  const site = (applied, backup) => {
    const db = new DatabaseSync(":memory:");
    db.exec("CREATE TABLE d1_migrations (id INTEGER PRIMARY KEY, name TEXT)");
    for (const f of applied) db.exec(fs.readFileSync(new URL(f, folder), "utf8")), db.prepare("INSERT INTO d1_migrations (name) VALUES (?)").run(f);
    if (backup) db.prepare("INSERT INTO backups (id, at, parts, bytes, rows, made_by) VALUES ('a', ?, 1, 1, 1, '')").run(backup);
    return { db, check: () => faults(async (sql, ...args) => db.prepare(sql).get(...args) ?? null, files.at(-1), now) };
  };
  const well = site(files, now - 25 * 3600);
  assert.deepEqual(await well.check(), []);
  assert.deepEqual(await site(files, now - 27 * 3600).check(), ["no recent backup"]);
  assert.deepEqual(await site(files).check(), ["no recent backup"]);
  assert.deepEqual(await site(files.slice(0, -1), now).check(), [`${files.at(-1)} is not applied`]);
  for (const t of ["posts", "projects", "users", "backups"]) {
    const s = site(files, now);
    s.db.exec(`PRAGMA foreign_keys = OFF; DROP TABLE ${t}`);
    assert.match((await s.check())[0], /did not answer/, t);
  }
});
