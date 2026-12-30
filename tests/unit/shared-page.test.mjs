// The copy of a public page that signed-out visitors share, run from worker.ts with a made-up site behind it and a clock
// that can be moved.
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(name, from, next) {
    if (name === "./.open-next/worker.js") return { url: "data:text/javascript,export default { fetch: (...a) => globalThis.EPIXO_APP(...a) }", shortCircuit: true };
    return next(/^\.\/[\w./-]+$/.test(name) && !/\.\w+$/.test(name) && from.parentURL?.includes("/apps/web/") ? name + ".ts" : name, from);
  },
});
const site = (await import("../../apps/web/worker.ts")).default, real = Date.now;

async function world(run) {
  let ahead = 0, answer = [200, "first"], asked = 0;
  const jobs = [], stored = new Map(), quiet = console.error;
  globalThis.EPIXO_APP = async () => { asked++; if (answer === "crash") throw new Error("crash"); return new Response(answer[1], { status: answer[0], headers: { "content-type": "text/html" } }); };
  globalThis.caches = { default: { match: async k => stored.get(k)?.clone(), put: async (k, r) => void stored.set(k, r), delete: async k => stored.delete(k) } };
  Date.now = () => real() + ahead * 1000; console.error = () => {};
  const env = { SITE_URL: "https://epixo.example", VERSION: { id: Math.random().toString() }, DB: { prepare: () => ({ bind: () => ({}) }), batch: async () => [] } }, ctx = { waitUntil: p => jobs.push(p) };
  // The totals wait five seconds on their own, so only the page's own work is waited for.
  const settle = async () => { await new Promise(r => setTimeout(r, 20)); };
  try {
    await run({
      visit: async (path = "/community") => { const r = await site.fetch(new Request("https://epixo.example" + path, { headers: { accept: "text/html" } }), env, ctx), text = await r.text(); await settle(); return [r.status, text.includes("could not load") ? "sorry" : text]; },
      later: s => { ahead += s; }, now: a => { answer = a; }, count: () => asked, stored,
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
