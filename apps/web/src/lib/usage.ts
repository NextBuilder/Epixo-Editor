// What the site uses of the database and of file storage, added up where it is used. Cloudflare's free plan allows so much a
// day and then refuses until midnight UTC.
export type Use = "rows_read" | "rows_written" | "file_reads" | "file_writes";
type Add = (what: Use, n: number) => void;
type Meta = { rows_read?: number; rows_written?: number };

function countDb(db: D1Database, add: Add): D1Database {
  const real = new WeakMap<object, D1PreparedStatement>();
  const seen = <T extends { meta?: unknown }>(r: T) => {
    const m = r.meta as Meta | undefined;
    add("rows_read", m?.rows_read ?? 0);
    add("rows_written", m?.rows_written ?? 0);
    return r;
  };
  const step = (s: D1PreparedStatement): D1PreparedStatement => {
    const mine = {
      bind: (...a: unknown[]) => step(s.bind(...a)),
      all: async () => seen(await s.all()),
      run: async () => seen(await s.run()),
      // The database's own "first" does not say how much it read.
      first: async (column?: string) => {
        const row = seen(await s.all<Record<string, unknown>>()).results[0];
        return (column === undefined ? row : row?.[column]) ?? null;
      },
    } as unknown as D1PreparedStatement;
    real.set(mine, s);
    return mine;
  };
  return {
    prepare: (sql: string) => step(db.prepare(sql)),
    batch: async (steps: D1PreparedStatement[]) => (await db.batch(steps.map(s => real.get(s)!))).map(seen),
  } as unknown as D1Database;
}

function countFiles(kv: KVNamespace, add: Add): KVNamespace {
  const counted = (what: Use, name: "get" | "getWithMetadata" | "put" | "delete") => (...a: unknown[]) => {
    add(what, 1);
    return (kv[name] as (...a: unknown[]) => unknown)(...a);
  };
  return { get: counted("file_reads", "get"), getWithMetadata: counted("file_reads", "getWithMetadata"), put: counted("file_writes", "put"), delete: counted("file_writes", "delete") } as unknown as KVNamespace;
}

export const counting = (e: CloudflareEnv, add: Add): CloudflareEnv => ({ ...e, DB: countDb(e.DB, add), ...(e.MEDIA_KV && { MEDIA_KV: countFiles(e.MEDIA_KV, add) }) });

// What the free plan allows in a day, and what happens above it. Cloudflare allows 1,000 files to be written and 1,000 deleted.
// Both are added up here, so the warning comes early rather than late.
export const LIMITS = {
  hits: { label: "Requests", most: 100_000, over: "the site stops answering" },
  rows_written: { label: "Database rows written", most: 100_000, over: "nothing can be saved" },
  rows_read: { label: "Database rows read", most: 5_000_000, over: "accounts and Community stop working" },
  file_writes: { label: "Files written or deleted", most: 1000, over: "pictures and backups cannot be stored" },
  file_reads: { label: "Files read", most: 100_000, over: "pictures stop loading" },
} as const;
const WARN = 50;

export type Today = { label: string; used: number; most: number; part: number; busiest: number; warn: string | null };
// Today against those limits, and the busiest of the days given. `n` says how much of something a day used.
export function todaysUse(n: (name: string, day: string) => number, days: string[]): Today[] {
  const today = days.at(-1)!, percent = (used: number, most: number) => Math.floor((used / most) * 100);
  return Object.entries(LIMITS).map(([name, { label, most, over }]) => {
    const used = n(name, today), part = percent(used, most);
    return {
      label, used, most, part, busiest: Math.max(...days.map(d => percent(n(name, d), most))),
      warn: part >= 100 ? `${label}: today's free limit is used up, so ${over} until midnight UTC.` : part >= WARN ? `${label}: ${part}% of today's free limit is used. At 100%, ${over} until midnight UTC.` : null,
    };
  });
}
