import { now } from "./now";

type Step = [sql: string, ...args: unknown[]];

// Files and rows cannot change together. So a file is listed here before it is written, and before it is deleted. The change
// that puts a new one in use takes it off the list, and whatever is still listed an hour later is removed.
export const toRemove = (keys: string[]): Step => ["INSERT OR REPLACE INTO leftovers (key, at) SELECT value, ?2 FROM json_each(?1)", JSON.stringify(keys), now()];
export const inUse = (keys: string[]): Step => ["DELETE FROM leftovers WHERE key IN (SELECT value FROM json_each(?1))", JSON.stringify(keys)];

export async function sweep(e: CloudflareEnv) {
  const old = (await e.DB.prepare("SELECT key FROM leftovers WHERE at < ? ORDER BY at LIMIT 500").bind(now() - 3600).all<{ key: string }>()).results.map(r => r.key);
  if (old.length) await e.MEDIA?.delete(old);
  // Versions are only ever kept in R2.
  for (const key of old) if (!key.startsWith("versions/")) await e.MEDIA_KV?.delete(key);
  const [sql, ...args] = inUse(old);
  if (old.length) await e.DB.prepare(sql).bind(...args).run();
}
