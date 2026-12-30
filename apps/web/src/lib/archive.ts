import { toRemove } from "./leftovers";
import { now } from "./now";

const DAY = 86400, ROUNDS = 5, AT_ONCE = 6, ROOM = 6_000_000;

// Every hour: moves versions over a day old from the database to R2. The file is written first and the row changes second, so
// a version is always whole in at least one place. Only a row whose text is complete moves.
export async function moveVersions(e: CloudflareEnv) {
  const files = e.MEDIA;
  if (!files) return;
  for (let round = 0; round < ROUNDS; round++) {
    const rows = (await e.DB.prepare(
      `SELECT v.id, v.json FROM (SELECT id, size, SUM(size) OVER (ORDER BY at, id) AS total FROM (SELECT id, at, size FROM versions WHERE file = '' AND at < ?1 AND size = octet_length(json) ORDER BY at, id LIMIT 100)) n
       JOIN versions v ON v.id = n.id WHERE n.total - n.size < ${ROOM}`,
    ).bind(now() - DAY).all<{ id: string; json: string }>()).results;
    if (!rows.length) return;
    const [sql, ...args] = toRemove(rows.map(r => `versions/${r.id}`));
    await e.DB.prepare(sql).bind(...args).run();
    for (let i = 0; i < rows.length; i += AT_ONCE) await Promise.all(rows.slice(i, i + AT_ONCE).map(r => files.put(`versions/${r.id}`, r.json, { httpMetadata: { contentType: "application/json" } })));
    await e.DB.prepare("UPDATE versions SET file = 'versions/' || id, json = '' WHERE file = '' AND id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(rows.map(r => r.id))).run();
  }
}

// The project inside a version, wherever it is kept. A file that cannot be found is a fault, never an empty project.
export async function openVersion(e: CloudflareEnv, v: { json: string; file: string }) {
  if (!v.file) return v.json;
  const kept = await e.MEDIA?.get(v.file);
  if (!kept) throw new Error(`${v.file} is missing`);
  return kept.text();
}
