// The site as it is, with a clock around it: tests/load.mjs copies this next to worker.ts and starts it on this computer only.
import site from "./worker";

const REAL = Symbol("real");
type Clock = { ms: number; n: number };
// The time each question took in all, to find the expensive ones.
const questions = new Map<string, Clock>();
// D1 with every question timed.
function timed(db: D1Database, c: Clock): D1Database {
  const time = async <T>(ask: Promise<T>, sql = "several") => {
    const t = performance.now(); c.n++;
    try { return await ask; } finally {
      const ms = performance.now() - t, q = questions.get(sql) ?? { ms: 0, n: 0 };
      c.ms += ms; q.ms += ms; q.n++; questions.set(sql, q);
    }
  };
  const SQL = Symbol("sql"), wrap = (s: D1PreparedStatement, sql: string): D1PreparedStatement => new Proxy(s, {
    get: (_, k) => k === REAL ? s : k === SQL ? sql : k === "bind" ? (...a: unknown[]) => wrap(s.bind(...a), sql) : (...a: unknown[]) => time((s as unknown as Record<string | symbol, (...a: unknown[]) => Promise<unknown>>)[k](...a), sql),
  });
  return new Proxy(db, { get: (_, k) =>
    k === "prepare" ? (sql: string) => wrap(db.prepare(sql), sql)
      : k === "batch" ? (l: D1PreparedStatement[]) => time(db.batch(l.map(s => (s as unknown as Record<symbol, D1PreparedStatement>)[REAL] ?? s)), "several: " + (l.at(-1) as unknown as Record<symbol, string>)[SQL])
        : (db as unknown as Record<string | symbol, unknown>)[k] });
}

export default {
  async fetch(request, env, ctx) {
    if (new URL(request.url).pathname === "/questions") return Response.json([...questions]);
    const c = { ms: 0, n: 0 }, headers = new Headers(request.headers);
    // Each made-up visitor has an address of their own.
    headers.set("cf-connecting-ip", headers.get("x-visitor") ?? "10.9.9.9");
    const t = performance.now(), res = await site.fetch!(new Request(request, { headers }), { ...env, DB: timed(env.DB, c) }, ctx), out = new Response(res.body, res);
    out.headers.set("x-took", `${(performance.now() - t).toFixed(1)} ${c.ms.toFixed(1)} ${c.n}`);
    return out;
  },
} satisfies ExportedHandler<CloudflareEnv>;
