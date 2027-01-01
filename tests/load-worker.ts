// The site as it is, with a clock and a counter around the database: tests/site-copy.mjs puts this next to worker.ts and starts
// it on this computer only.
import site from "./worker";

const REAL = Symbol("real");
type Clock = { ms: number; n: number };
// The time each question took in all, to find the expensive ones.
const questions = new Map<string, Clock>();
// The rows read and written since the start, as Cloudflare counts them.
const rows = { read: 0, written: 0 };
function count(r: unknown) {
  for (const one of Array.isArray(r) ? r : [r]) { const m = (one as D1Result | null)?.meta; rows.read += m?.rows_read ?? 0; rows.written += m?.rows_written ?? 0; }
  return r;
}
// D1 with every question timed.
function timed(db: D1Database, c: Clock): D1Database {
  const time = async <T>(ask: Promise<T>, sql = "several") => {
    const t = performance.now(); c.n++;
    try { return count(await ask) as T; } finally {
      const ms = performance.now() - t, q = questions.get(sql) ?? { ms: 0, n: 0 };
      c.ms += ms; q.ms += ms; q.n++; questions.set(sql, q);
    }
  };
  const SQL = Symbol("sql"), wrap = (s: D1PreparedStatement, sql: string): D1PreparedStatement => new Proxy(s, {
    // first() does not say how many rows it read, so all() is asked instead.
    get: (_, k) => k === "first" ? async (name?: string) => { const row = (await time(s.all<Record<string, unknown>>(), sql)).results[0] ?? null; return name && row ? row[name] : row; } : k === REAL ? s : k === SQL ? sql : k === "bind" ? (...a: unknown[]) => wrap(s.bind(...a), sql) : (...a: unknown[]) => time((s as unknown as Record<string | symbol, (...a: unknown[]) => Promise<unknown>>)[k](...a), sql),
  });
  return new Proxy(db, { get: (_, k) =>
    k === "prepare" ? (sql: string) => wrap(db.prepare(sql), sql)
      : k === "batch" ? (l: D1PreparedStatement[]) => time(db.batch(l.map(s => (s as unknown as Record<symbol, D1PreparedStatement>)[REAL] ?? s)), "several: " + (l.at(-1) as unknown as Record<symbol, string>)[SQL])
        : (db as unknown as Record<string | symbol, unknown>)[k] });
}

export default {
  async fetch(request, env, ctx) {
    const asked = new URL(request.url).pathname;
    if (asked === "/up") return new Response("yes");
    if (asked === "/rows") return Response.json(rows);
    if (asked === "/questions") return Response.json([...questions]);
    const c = { ms: 0, n: 0 }, headers = new Headers(request.headers);
    // Each made-up visitor has an address of their own.
    headers.set("cf-connecting-ip", headers.get("x-visitor") ?? "10.9.9.9");
    const t = performance.now(), res = await site.fetch!(new Request(request, { headers }), { ...env, DB: timed(env.DB, c) }, ctx), out = new Response(res.body, res);
    out.headers.set("x-took", `${(performance.now() - t).toFixed(1)} ${c.ms.toFixed(1)} ${c.n}`);
    return out;
  },
  scheduled: (event, env, ctx) => site.scheduled!(event, { ...env, DB: timed(env.DB, { ms: 0, n: 0 }) }, ctx),
} satisfies ExportedHandler<CloudflareEnv>;
