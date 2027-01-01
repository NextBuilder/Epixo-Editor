import { createHash } from "node:crypto";

// Usage: node scripts/smoke.mjs [address] [--quiet]
// --quiet leaves out the checks that the owner's security page records, so checking every hour does not bury real events.
const quiet = process.argv.includes("--quiet");
const base = process.argv.slice(2).find(a => a !== "--quiet") ?? "http://localhost:8787";
const fetch = (url, o = {}) => globalThis.fetch(url, { ...o, headers: { "user-agent": "epixo-check", ...o.headers } });
const pages = ["/", "/community", "/makers", "/boards", "/library", "/templates", "/docs", "/docs/getting-started", "/docs/ai", "/pricing", "/connect", "/privacy", "/terms", "/login", "/editor/", "/manifest.webmanifest", "/robots.txt", "/sitemap.xml"];

async function waitForServer() {
  for (let i = 0; i < 90; i++) {
    try {
      if ((await fetch(base + "/")).status < 500) return;
    } catch {}
    await new Promise(r => setTimeout(r, 1000));
  }
  throw new Error(`Server at ${base} did not start`);
}

await waitForServer();
let failed = 0;
for (const p of pages) {
  const r = await fetch(base + p, { redirect: "manual" });
  const ok = r.status === 200;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${r.status} ${p}`);
}

const login = await fetch(base + "/api/auth/dev?next=/dashboard", { redirect: "manual" });
const cookie = login.headers.get("set-cookie")?.split(";")[0];
const me = cookie ? await fetch(base + "/api/projects", { headers: { cookie } }) : null;
const live = base.startsWith("https:");
const signedIn = live ? !cookie : login.status === 307 && me?.status === 200;
if (!signedIn) failed++;
console.log(`${signedIn ? "ok  " : "FAIL"} ${live ? "test sign-in is refused on the live site" : "test sign-in and account API"}`);

if (!quiet) {
  const mcp = await fetch(base + "/api/mcp/epx_not_a_real_token_000000000000", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
  if (mcp.status !== 401) failed++;
  console.log(`${mcp.status === 401 ? "ok  " : "FAIL"} AI connection links are checked`);

  const blocked = await fetch(base + "/api/waitlist", { method: "POST", headers: { origin: "https://evil.example", "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body: JSON.stringify({ email: "smoke@example.com" }) });
  if (blocked.status !== 403) failed++;
  console.log(`${blocked.status === 403 ? "ok  " : "FAIL"} cross-site request is blocked`);
}

async function check(name, ok) {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}`);
}

const health = await fetch(base + "/api/health"), said = await health.text();
await check(live ? "the health check says ok" : "the health check says only ok or not ok", live ? health.status === 200 && said === "ok" : said === (health.status === 200 ? "ok" : "not ok"));

const html = { headers: { accept: "text/html" } };
const home = await fetch(base + "/", html);
await check("pages send a Content Security Policy", /frame-ancestors 'none'/.test(home.headers.get("content-security-policy") ?? ""));
for (const p of ["/", "/docs", "/community", "/nothing-here", "/editor/"]) {
  const r = await fetch(base + p, html);
  const rule = (r.headers.get("content-security-policy") ?? "").match(/script-src ([^;]+)/)?.[1] ?? "";
  const scripts = [...(await r.text()).matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(m => m[2] && !/ld\+json/.test(m[1]));
  const allowed = ([, attributes, code]) => {
    const nonce = attributes.match(/nonce="([^"]+)"/)?.[1];
    return (nonce && rule.includes(`'nonce-${nonce}'`)) || rule.includes(`'sha256-${createHash("sha256").update(code).digest("base64")}'`);
  };
  await check(`only its own scripts can run on ${p}`, !rule.includes("unsafe-inline") && scripts.length > 0 && scripts.every(allowed));
}
let shared = false;
for (let i = 0; i < 10 && !shared; i++) {
  const r = await fetch(base + "/pricing", html);
  await r.text();
  shared = r.headers.get("x-epixo-cache") === "hit";
}
await check("signed-out visitors share a ready page", shared);
const editor = await (await fetch(base + "/editor/")).text();
const boot = [...editor.matchAll(/(?:src|href)="(v\/[^"]+)"/g)].map(m => m[1]);
// The editor asks for the zip tool by itself, a little later.
if (boot.length) boot.push(`${boot[0].split("/").slice(0, 2).join("/")}/jszip.min.js`);
const parts = await Promise.all(boot.map(f => fetch(`${base}/editor/${f}`)));
await check("editor files load and are kept by browsers", boot.length >= 6 && parts.every(r => r.ok && /immutable/.test(r.headers.get("cache-control") ?? "")));
let shut = true;
for (const p of ["/admin", "/admin/people", "/admin/audit", "/admin/backups", "/admin/verify", ...(quiet ? [] : ["/api/admin/audit", "/api/admin/backups/x"])]) shut &&= (await fetch(base + p, { headers: { accept: "text/html", ...(cookie ? { cookie } : {}) }, redirect: "manual" })).status === 404;
if (!quiet) for (const [method, p] of [["PATCH", "/api/admin/settings"], ["GET", "/api/admin/settings"], ["PUT", "/api/admin/settings"], ["POST", "/api/admin/backups"], ["POST", "/api/admin/two-factor"], ["PATCH", "/api/admin/people/x"], ["DELETE", "/api/admin/projects/x"]]) shut &&= (await fetch(base + p, { method, headers: { origin: base, "content-type": "application/json", ...(cookie ? { cookie } : {}) }, ...(method === "GET" ? {} : { body: "{}" }) })).status === 404;
await check("the dashboard does not exist for anyone else", shut);
await check("scanner addresses are refused", (await fetch(base + "/.env")).status === 404 && (await fetch(base + "/wp-login.php")).status === 404);
if (cookie) {
  const mine = await fetch(base + "/community", { headers: { accept: "text/html", cookie } });
  await check("signed-in visitors never get a shared page where theirs could differ", !mine.headers.has("x-epixo-cache"));
}
await check("sign-in answers need the cookie that started them", /error=failed/.test((await fetch(base + "/api/auth/github/callback?code=x&state=y", { redirect: "manual" })).headers.get("location") ?? ""));

if (failed) {
  console.error(`${failed} smoke check(s) failed`);
  process.exit(1);
}
console.log("All smoke checks passed");
// Answers nobody read can keep their connections, and this script, open for minutes.
process.exit(0);
