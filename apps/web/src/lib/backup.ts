import { masterKey, seal, unseal } from "./two-factor";
import { newId } from "./id";
import { rowSql } from "./backup-sql";

// A backup is a list of SQL statements that put back anything missing. It is packed, then encrypted with a key that is not
// in the database. Sign-ins, two-factor secrets and AI connection links are left out: nobody needs them back, and a thief would.
const TABLES = ["users", "teams", "team_members", "projects", "versions", "posts", "likes", "saves", "comments", "follows", "reports", "hire_requests", "notifications", "parts", "waitlist", "ai_usage", "badges", "user_badges", "announcements", "settings", "audit", "counts"];
export const KEEP_DAYS = 30;
const PART = 4_000_000;

const squeeze = async (data: BufferSource, by: "gzip" | "gunzip") =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(by === "gzip" ? new CompressionStream("gzip") : new DecompressionStream("gzip"))).arrayBuffer());

const put = (e: CloudflareEnv, key: string, data: Uint8Array) => (e.MEDIA ? e.MEDIA.put(key, data) : e.MEDIA_KV!.put(key, data as unknown as ArrayBuffer, { expirationTtl: (KEEP_DAYS + 5) * 86400 }));
const get = async (e: CloudflareEnv, key: string) => (e.MEDIA ? ((await (await e.MEDIA.get(key))?.arrayBuffer()) ?? null) : e.MEDIA_KV!.get(key, "arrayBuffer"));

export async function makeBackup(e: CloudflareEnv, by: string) {
  const master = masterKey(e);
  if (!master) throw new Error("Backups need a key. Set DATA_KEY to at least 32 characters first.");
  const id = newId(12), at = Math.floor(Date.now() / 1000);
  let text = "PRAGMA defer_foreign_keys = ON;\n", parts = 0, bytes = 0, rows = 0;
  const flush = async () => {
    if (!text) return;
    const data = await seal(await squeeze(new TextEncoder().encode(text), "gzip"), master, `backup ${id} ${parts}`);
    await put(e, `backups/${id}/${parts++}`, data);
    bytes += data.length;
    text = "";
  };
  for (const table of TABLES) {
    const size = table === "projects" || table === "versions" || table === "posts" || table === "parts" ? 15 : 500, keyed = table !== "counts";
    for (let last = 0; ; ) {
      const page = (await (keyed ? e.DB.prepare(`SELECT rowid AS _row, * FROM "${table}" WHERE rowid > ? ORDER BY rowid LIMIT ${size}`).bind(last) : e.DB.prepare(`SELECT * FROM "${table}"`)).all<Record<string, unknown>>()).results;
      for (const { _row, ...row } of page) {
        text += rowSql(table, row);
        last = Number(_row);
        rows++;
        if (text.length > PART) await flush();
      }
      if (!keyed || page.length < size) break;
    }
  }
  await flush();
  // It counts only once every part has been read back and opened. Storage can take a moment to show a new file.
  for (let n = 0; n < parts; n++) for (let tries = 1; !(await readBackup(e, id, n)); tries++) {
    if (tries === 4) throw new Error(`Part ${n} of a new backup cannot be opened`);
    await new Promise(r => setTimeout(r, 1000));
  }
  await e.DB.prepare("INSERT INTO backups (id, at, parts, bytes, rows, made_by) VALUES (?, ?, ?, ?, ?, ?)").bind(id, at, parts, bytes, rows, by).run();
  return { id, at, parts, bytes, rows };
}

export async function readBackup(e: CloudflareEnv, id: string, part: number) {
  const master = masterKey(e), data = await get(e, `backups/${id}/${part}`);
  const open = master && data ? await unseal(new Uint8Array(data), master, `backup ${id} ${part}`) : null;
  return open && squeeze(open as BufferSource, "gunzip");
}

export async function dropBackup(e: CloudflareEnv, b: { id: string; parts: number }) {
  for (let n = 0; n < b.parts; n++) await (e.MEDIA ?? e.MEDIA_KV!).delete(`backups/${b.id}/${n}`);
  await e.DB.prepare("DELETE FROM backups WHERE id = ?").bind(b.id).run();
}

// Once a day: a fresh backup, and the ones older than a month are removed.
export async function dailyBackup(e: CloudflareEnv) {
  const t = Math.floor(Date.now() / 1000), last = await e.DB.prepare("SELECT MAX(at) AS at FROM backups WHERE made_by = ''").first<{ at: number | null }>();
  if (t - (last?.at ?? 0) < 23.5 * 3600 || !masterKey(e)) return;
  await makeBackup(e, "");
  for (const b of (await e.DB.prepare("SELECT id, parts FROM backups WHERE at < ? LIMIT 20").bind(t - KEEP_DAYS * 86400).all<{ id: string; parts: number }>()).results) await dropBackup(e, b);
}
