// What the site counts of its own use, and what the dashboard says about it.
import test from "node:test";
import assert from "node:assert/strict";
import { counting, todaysUse, LIMITS } from "../../apps/web/src/lib/usage.ts";

test("everything asked of the database and the files is counted, and answers stay the same", async () => {
  const used = {}, meta = { rows_read: 7, rows_written: 2 };
  const step = (...args) => ({ args, bind: (...a) => step(...a), all: async () => ({ results: args[0] === "none" ? [] : [{ a: 1, b: null }], meta }), run: async () => ({ results: [], meta }) });
  const files = new Map([["k", "v"]]);
  const e = counting({ SITE_URL: "x", DB: { prepare: () => step(), batch: async l => { assert.ok(l.every(s => s.args)); return l.map(() => ({ results: [], meta })); } }, MEDIA_KV: { get: async k => files.get(k), put: async (k, v) => void files.set(k, v), delete: async k => void files.delete(k) } }, (what, n) => { used[what] = (used[what] ?? 0) + n; });
  assert.equal(e.SITE_URL, "x");
  assert.deepEqual(await e.DB.prepare("").bind(1).first(), { a: 1, b: null });
  assert.equal(await e.DB.prepare("").first("a"), 1);
  assert.equal(await e.DB.prepare("").first("b"), null);
  assert.equal(await e.DB.prepare("").bind("none").first(), null);
  assert.equal((await e.DB.prepare("").bind(1).all()).results.length, 1);
  await e.DB.prepare("").run();
  await e.DB.batch([e.DB.prepare("").bind(1), e.DB.prepare("")]);
  assert.deepEqual(used, { rows_read: 56, rows_written: 16 });
  await e.MEDIA_KV.put("n", "1"); await e.MEDIA_KV.delete("n");
  assert.equal(await e.MEDIA_KV.get("k"), "v");
  assert.deepEqual([used.file_writes, used.file_reads], [2, 1]);
  assert.equal(counting({ DB: {} }, () => {}).MEDIA_KV, undefined);
});

test("the dashboard warns from half of a free limit, and says what happens above it", () => {
  const days = ["2026-01-01", "2026-01-02"], on = (today, before = {}) => todaysUse((name, day) => (day === days[1] ? today : before)[name] ?? 0, days);
  assert.deepEqual(on({}).map(u => [u.used, u.part, u.warn]), Object.keys(LIMITS).map(() => [0, 0, null]));
  const [hits, written] = on({ hits: 49_999, rows_written: 50_000 }, { hits: 90_000 });
  assert.deepEqual([hits.part, hits.warn, hits.busiest], [49, null, 90]);
  assert.match(written.warn, /^Database rows written: 50% of today's free limit is used\. At 100%, nothing can be saved until midnight UTC\.$/);
  assert.match(on({ hits: 120_000 })[0].warn, /used up, so the site stops answering/);
});
