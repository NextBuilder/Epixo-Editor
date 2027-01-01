// The API's own front door (apps/web/src/edge/api.ts): every route is there, and answers the way the Next.js server did.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { AsyncLocalStorage } from "node:async_hooks";
import { registerHooks } from "node:module";

const WEB = new URL("../../apps/web/", import.meta.url), HEADERS = new URL("public/_headers", WEB), here = new AsyncLocalStorage();
Object.defineProperty(globalThis, Symbol.for("test-context"), { get: () => here.getStore() });
globalThis.EPIXO_RUN = (req, env, ctx, run) => here.run({ env, ctx }, run);
const js = text => ({ url: "data:text/javascript," + encodeURIComponent(text), shortCircuit: true });
registerHooks({
  resolve(name, from, next) {
    if (name.endsWith("/cloudflare/init.js")) return js("export const runWithCloudflareRequestContext = (...a) => globalThis.EPIXO_RUN(...a)");
    if (name.endsWith("public/_headers")) return js(`export default ${JSON.stringify(fs.readFileSync(HEADERS, "utf8"))}`);
    if (name === "@opennextjs/cloudflare") return js("export const getCloudflareContext = async () => globalThis[Symbol.for('test-context')]");
    if (name === "next/headers") return next(new URL("src/edge/next-headers.ts", WEB).href, from);
    const file = name.startsWith("@/") ? new URL("src/" + name.slice(2), WEB).href : name;
    return next(/^(file:|\.)/.test(file) && from.parentURL?.includes("/apps/web/src/") && !/\.\w+$/.test(file) ? file + ".ts" : file, from);
  },
  load(url, context, next) { return url.endsWith(".json") ? { format: "json", source: fs.readFileSync(new URL(url)), shortCircuit: true } : next(url, context); },
});
const { ROUTES, api, routeOf } = await import(new URL("src/edge/api.ts", WEB));

const LEFT = /^\/api\/(admin|auth|me\/sign-in)(\/|$)/;
const files = fs.readdirSync(new URL("src/app/api/", WEB), { recursive: true }).filter(f => f.endsWith("route.ts")).map(f => "/api/" + f.replaceAll("\\", "/").replace(/\/route\.ts$/, ""));

test("every address of the API answers without the Next.js server, except signing in and the dashboard", () => {
  assert.deepEqual(Object.keys(ROUTES).sort(), files.filter(f => !LEFT.test(f)).sort());
  for (const name of files) {
    const found = routeOf(name.replace("[...key]", "posts/a/b.png").replace(/\[\w+\]/g, "ab1"));
    assert.equal(found?.name ?? null, LEFT.test(name) ? null : name);
  }
  assert.deepEqual(routeOf("/api/media/posts/a/b.png").params, { key: ["posts", "a", "b.png"] });
  assert.deepEqual(routeOf("/api/projects/p1/versions/v2").params, { id: "p1", version: "v2" });
  for (const p of ["/api", "/api/", "/api/me/", "/api/%6de", "/api//me", "/api/nothing", "/api/admin/people/x", "/api/media", "/me", "/api/projects/a/b", "/API/me"]) assert.equal(routeOf(p), null, p);
});

test("routes that stay out set no cookies and redirect nobody", () => {
  for (const name of files.filter(f => !LEFT.test(f))) assert.doesNotMatch(fs.readFileSync(new URL(`src/app${name}/route.ts`, WEB), "utf8"), /next\/|redirect\(|endSession|startSession|lib\/auth"/, name);
});

test("answers carry the security headers, and a fault says nothing", async () => {
  const env = { SITE_URL: "https://epixo.example", DB: { prepare: () => ({ bind: () => ({ all: async () => { throw new Error("secret detail"); }, first: async () => { throw new Error("secret detail"); } }) }) } }, quiet = console.error;
  const ask = (path, o) => api(new Request("https://epixo.example" + path, o), env, { waitUntil() {} });
  const r = await ask("/api/me");
  assert.deepEqual([r.status, await r.json()], [200, { user: null }]);
  for (const line of fs.readFileSync(HEADERS, "utf8").split(/\n\s*\n/)[0].split("\n").slice(1)) { const i = line.indexOf(":"); assert.equal(r.headers.get(line.slice(0, i).trim()), line.slice(i + 1).trim()); }
  const head = await ask("/api/me", { method: "HEAD" });
  assert.deepEqual([head.status, await head.text()], [200, ""]);
  assert.equal((await ask("/api/me", { method: "POST" })).status, 405);
  assert.equal(await ask("/api/auth/github"), null);
  const said = []; // Node.js prints its own notices here too.
  console.error = (...a) => { if (!/^\(node:/.test(a[0])) said.push(a[0]); };
  try {
    const bad = await ask("/api/me", { headers: { cookie: `__Host-epx_session=${"a".repeat(40)}` } });
    assert.deepEqual([bad.status, await bad.text(), said], [500, "Internal Server Error", ["/api/me"]]);
  } finally { console.error = quiet; }
});
