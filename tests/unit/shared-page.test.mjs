// The copy of a public page that signed-out visitors share, run from worker.ts with a made-up site behind it and a clock
// that can be moved.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(name, from, next) {
    if (name === "./.open-next/worker.js") return { url: "data:text/javascript,export default { fetch: (...a) => globalThis.EPIXO_APP(...a) }", shortCircuit: true };
    return next(/^\.\/[\w./-]+$/.test(name) && !/\.\w+$/.test(name) && from.parentURL?.includes("/apps/web/") ? name + ".ts" : name, from);
  },
});
const site = (await import("../../apps/web/worker.ts")).default, real = Date.now;

async function world(run, bindings = {}) {
  let ahead = 0, answer = [200, "first"], asked = 0;
  const jobs = [], stored = new Map(), quiet = console.error;
  globalThis.EPIXO_APP = async req => { asked++; if (typeof answer === "function") return answer(req); if (answer === "crash") throw new Error("crash"); return new Response(answer[1], { status: answer[0], headers: { "content-type": "text/html" } }); };
  globalThis.caches = { default: { match: async k => stored.get(k)?.clone(), put: async (k, r) => void stored.set(k, r), delete: async k => stored.delete(k) } };
  Date.now = () => real() + ahead * 1000; console.error = () => {};
  const env = { SITE_URL: "https://epixo.example", VERSION: { id: Math.random().toString() }, DB: { prepare: () => ({ bind: () => ({}) }), batch: async () => [] }, ...bindings }, ctx = { waitUntil: p => jobs.push(p) };
  // The totals wait five seconds on their own, so only the page's own work is waited for.
  const settle = async () => { await new Promise(r => setTimeout(r, 20)); };
  try {
    await run({
      visit: async (path = "/community") => { const r = await site.fetch(new Request("https://epixo.example" + path, { headers: { accept: "text/html" } }), env, ctx), text = await r.text(); await settle(); return [r.status, text.includes("could not load") ? "sorry" : text]; },
      env, ctx, jobs, later: s => { ahead += s; }, now: a => { answer = a; }, count: () => asked, stored,
    });
  } finally { Date.now = real; console.error = quiet; }
}

test("the last good page stays while a new one cannot be made", () => world(async w => {
  assert.deepEqual(await w.visit(), [200, "first"]);
  for (const fault of [[500, "broken"], [503, "broken"], "crash"]) {
    w.now(fault);
    w.later(70);
    for (let i = 0; i < 3; i++) assert.deepEqual(await w.visit(), [200, "first"]);
  }
  w.later(3600);
  assert.deepEqual(await w.visit(), [200, "first"], "an hour later");
  w.now([200, "second"]);
  w.later(10);
  assert.deepEqual(await w.visit(), [200, "second"], "a page that old is made again before it is shown");
}));

test("a fault is not asked about by every visitor", () => world(async w => {
  await w.visit(); w.now([500, "broken"]); w.later(700);
  const was = w.count();
  for (let i = 0; i < 10; i++) await w.visit();
  assert.equal(w.count() - was, 1);
}));

test("a page that is really gone is forgotten, and then a fault cannot bring it back", () => world(async w => {
  for (const [gone, status] of [["/u/ann", 404], ["/u/bob", 410]]) {
    w.now([200, "here"]); await w.visit(gone);
    w.now([status, "gone"]); w.later(70);
    await w.visit(gone);
    assert.deepEqual(await w.visit(gone), [status, "gone"]);
    w.now([500, "broken"]);
    assert.deepEqual(await w.visit(gone), [500, "sorry"]);
  }
}));

test("someone who comes first during a fault sees a clear page, and it is never kept", () => world(async w => {
  w.now([500, ""]);
  assert.deepEqual(await w.visit(), [500, "sorry"]);
  w.now("crash");
  assert.deepEqual(await w.visit("/makers"), [500, "sorry"]);
  assert.equal(w.stored.size, 0);
  w.now([200, "well"]);
  assert.deepEqual(await w.visit(), [200, "well"]);
}));

test("a crowd asking for a page that is not kept yet gets one page, made once", () => world(async w => {
  const slow = async () => { await new Promise(r => setTimeout(r, 30)); return new Response("made", { headers: { "content-type": "text/html" } }); };
  w.now(slow);
  const all = await Promise.all(Array.from({ length: 200 }, () => w.visit("/community?q=clock")));
  assert.ok(all.every(a => a[0] === 200 && a[1] === "made"));
  assert.equal(w.count(), 1);
  // When it cannot be made, everyone hears so at once, and the next visitor tries again.
  w.now(async () => { await new Promise(r => setTimeout(r, 30)); return new Response("", { status: 500 }); });
  assert.ok((await Promise.all(Array.from({ length: 50 }, () => w.visit("/makers")))).every(a => a[0] === 500));
  assert.equal(w.count(), 2);
  w.now([200, "well"]);
  assert.deepEqual(await w.visit("/makers"), [200, "well"]);
}));

test("a project's page is shared by everyone, and one that was hidden is gone within a minute", () => world(async w => {
  const cookie = "epx_session=" + "a".repeat(40), ask = async headers => { const r = await site.fetch(new Request("https://epixo.example/community/abc", { headers: { accept: "text/html", ...headers } }), w.env, w.ctx); return [r.status, await r.text()]; };
  w.now(async req => new Response(req.headers.has("cookie") ? "personal" : "for everyone", { headers: { "content-type": "text/html" } }));
  assert.deepEqual(await ask({}), [200, "for everyone"]);
  await new Promise(r => setTimeout(r, 20));
  assert.deepEqual(await ask({ cookie }), [200, "for everyone"]);
  assert.equal(w.count(), 1);
  // Hidden: nobody sees it any more, except the maker, whose own request is asked with their cookie.
  w.now(async req => (req.headers.has("cookie") ? new Response("still mine", { headers: { "content-type": "text/html" } }) : new Response("gone", { status: 404 })));
  w.later(61);
  assert.equal((await ask({}))[0], 404);
  assert.deepEqual(await ask({ cookie }), [200, "still mine"]);
}));

// Cloudflare's counters: so many a minute for each key.
const counter = max => { const n = new Map(); return { limit: async ({ key }) => { n.set(key, (n.get(key) ?? 0) + 1); return { success: n.get(key) <= max }; } }; };
const wrangler = fs.readFileSync(new URL("../../apps/web/wrangler.jsonc", import.meta.url), "utf8");
const counters = () => Object.fromEntries([...wrangler.matchAll(/"name": "(\w+_LIMIT)".*?"limit": (\d+)/g)].map(([, name, n]) => [name, counter(Number(n))]));

test("fifty signed-in people behind one address are not blocked, and a flood still is", async () => {
  const token = i => `${"person".repeat(4)}${String(i).padStart(6, "0")}`, hash = t => createHash("sha256").update(t).digest("hex"), real = new Map(Array.from({ length: 60 }, (_, i) => [hash(token(i)), `u${i}`]));
  let questions = 0;
  const DB = { prepare: sql => ({ bind: (id) => ({ first: async () => { if (!/FROM sessions/.test(sql)) return null; questions++; return real.has(id) ? { id: real.get(id) } : null; } }) }), batch: async () => [] };
  await world(async w => {
    w.now(async () => new Response("{}", { headers: { "content-type": "application/json" } }));
    const ask = async (cookie, method = "GET") => (await site.fetch(new Request("https://epixo.example/api/projects/x", { method, headers: { "cf-connecting-ip": "10.0.0.1", ...(cookie && { cookie: `__Host-epx_session=${cookie}` }) } }), w.env, w.ctx)).status;
    // A busy minute in a classroom: each opens pages and saves every few seconds.
    for (let i = 0; i < 50; i++) for (let n = 0; n < 60; n++) assert.equal(await ask(token(i), n % 3 ? "GET" : "PUT"), 200, `person ${i} was blocked at request ${n}`);
    assert.equal(questions, 50, "the database is asked about every request");
    const passed = async (n, cookie) => { let ok = 0; for (let i = 0; i < n; i++) if ((await ask(cookie(i))) === 200) ok++; return ok; };
    assert.equal(await passed(1000, () => token(55)), 600, "one account may flood");
    // Without a real session everything counts for the address, whatever the cookie says.
    assert.equal(await passed(700, () => null), 600);
    assert.equal(await passed(1500, i => `made-up-cookie-number-${i}`), 0, "made-up cookies get around the limit");
    assert.ok(questions <= 50 + 1 + 600);
    assert.equal(await ask(token(3)), 200, "the flood blocks people at the same address");
  }, { ...counters(), DB });
});

test("searching has its own, lower limit, and what others just searched for is free", () => world(async w => {
  let ok = 0;
  for (let i = 0; i < 100; i++) if ((await w.visit(`/community?q=word${i}`))[0] === 200) ok++;
  assert.equal(ok, 60);
  for (let i = 0; i < 100; i++) assert.equal((await w.visit("/community?q=word1"))[0], 200);
  assert.equal((await w.visit("/community?sort=new"))[0], 200);
  assert.equal((await site.fetch(new Request("https://epixo.example/api/posts?q=clock"), w.env, w.ctx)).status, 429);
}, counters()));

test("views are added up and written once, and a maker's own are left out", () => world(async w => {
  // The totals of the tests before this one are written first.
  await new Promise(r => setTimeout(r, 5200));
  const wrote = [];
  w.env.DB = { prepare: sql => ({ bind: (...a) => ({ sql, a, first: async () => null }) }), batch: async l => { wrote.push(...l.filter(s => /SET views/.test(s.sql)).map(s => s.a)); return []; } };
  for (let i = 0; i < 25; i++) await w.visit("/community/abc");
  w.now(async () => new Response("{}", { headers: { "content-type": "application/json", "x-epixo-view": "abc" } }));
  const r = await site.fetch(new Request("https://epixo.example/api/posts/abc/me", { headers: { cookie: "epx_session=" + "b".repeat(40) } }), w.env, w.ctx);
  assert.equal(r.headers.get("x-epixo-view"), null);
  await Promise.all(w.jobs);
  assert.deepEqual(wrote, [[26, "abc"]]);
}));
