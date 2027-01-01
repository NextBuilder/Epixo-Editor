import { masterKey, seal, unseal } from "./two-factor";
import { newId } from "./id";
import { rowSql } from "./backup-sql";

// A backup is a list of SQL statements that put back anything missing. It is packed, then encrypted with a key that is not
// in the database. Sign-ins, two-factor secrets and AI connection links are left out: nobody needs them back, and a thief would.
const TABLES = ["users", "teams", "team_members", "projects", "versions", "posts", "likes", "saves", "comments", "follows", "reports", "hire_requests", "notifications", "parts", "waitlist", "ai_usage", "badges", "user_badges", "announcements", "settings", "audit", "counts", "totals"];
export const KEEP_DAYS = 30;
const PART = 8_000_000, PAGE = 6_000_000;
const HEAVY = new Set(["projects", "versions", "posts", "parts"]);
type Row = Record<string, unknown>;

const squeeze = async (data: BufferSource, by: "gzip" | "gunzip") =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(by === "gzip" ? new CompressionStream("gzip") : new DecompressionStream("gzip"))).arrayBuffer());

const put = (e: CloudflareEnv, key: string, data: Uint8Array) => (e.MEDIA ? e.MEDIA.put(key, data) : e.MEDIA_KV!.put(key, data as unknown as ArrayBuffer, { expirationTtl: (KEEP_DAYS + 5) * 86400 }));
// Backups made before R2 was switched on are still in KV.
const get = async (e: CloudflareEnv, key: string) => (await (await e.MEDIA?.get(key))?.arrayBuffer()) ?? (await e.MEDIA_KV?.get(key, "arrayBuffer")) ?? null;
const remove = (e: CloudflareEnv, id: string, parts: number) => Promise.all(Array.from({ length: parts }, (_, n) => `backups/${id}/${n}`).flatMap(key => [e.MEDIA?.delete(key), e.MEDIA_KV?.delete(key)]));

// Reads a table from the first row to the last. Rows with a whole project in them are read a few megabytes at a time, so a
// large database needs few questions and little memory. Totals are counted by the database and left out: putting the rows
// back counts them again.
async function* rowsOf(e: CloudflareEnv, table: string): AsyncGenerator<Row[]> {
  if (table === "counts" || table === "totals") {
    yield (await e.DB.prepare(`SELECT * FROM ${table}`).all<Row>()).results;
    return;
  }
  const heavy = HEAVY.has(table), most = heavy ? 5000 : 2000;
  const sql = heavy
    ? `WITH next AS (SELECT rowid AS r, SUM(octet_length(json)) OVER (ORDER BY rowid) AS total, ROW_NUMBER() OVER (ORDER BY rowid) AS n FROM (SELECT rowid, json FROM "${table}" WHERE rowid > ?1 ORDER BY rowid LIMIT ${most}))
       SELECT t.rowid AS _row, t.* FROM next JOIN "${table}" t ON t.rowid = next.r WHERE next.total <= ${PAGE} OR next.n = 1 ORDER BY t.rowid`
    : `SELECT rowid AS _row, * FROM "${table}" WHERE rowid > ?1 ORDER BY rowid LIMIT ${most}`;
  for (let last = 0; ; ) {
    const page = (await e.DB.prepare(sql).bind(last).all<Row>()).results;
    if (!page.length) return;
    last = Number(page.at(-1)!._row);
    yield page.map(({ _row, used, made_posts, made_likes, made_remixes, score, ...row }) => row);
    if (!heavy && page.length < most) return;
  }
}

// The files a row needs: pictures and earlier versions. They are kept beside the database, so a backup names them but does not
// hold them.
function filesOf(table: string, row: Row): string[] {
  if (table === "versions") return row.file ? [String(row.file)] : [];
  if (table === "users") return String(row.avatar ?? "").startsWith("/api/media/") ? [String(row.avatar).slice("/api/media/".length)] : [];
  if (table !== "posts") return [];
  try { return (JSON.parse(String(row.images)) as string[]).filter(k => !k.startsWith("/")); } catch { return []; }
}

export async function makeBackup(e: CloudflareEnv, by: string) {
  const master = masterKey(e);
  if (!master) throw new Error("Backups need a key. Set DATA_KEY to at least 32 characters first.");
  const id = newId(12), at = Math.floor(Date.now() / 1000), files: string[] = [];
  let text = "PRAGMA defer_foreign_keys = ON;\n", parts = 0, bytes = 0, rows = 0;
  const flush = async () => {
    if (!text) return;
    const data = await seal(await squeeze(new TextEncoder().encode(text), "gzip"), master, `backup ${id} ${parts}`);
    text = "";
    await put(e, `backups/${id}/${parts++}`, data);
    bytes += data.length;
  };
  try {
    for (const table of TABLES) for await (const page of rowsOf(e, table)) for (const row of page) {
      text += rowSql(table, row);
      files.push(...filesOf(table, row));
      rows++;
      if (text.length > PART) await flush();
    }
    if (files.length) text += `-- ${files.length} pictures and earlier versions are kept beside the database and are not in this file:\n${files.map(p => `-- ${p.replace(/\s/g, " ")}\n`).join("")}`;
    await flush();
    // It counts only once every part has been read back and opened. Storage can take a moment to show a new file.
    for (let n = 0; n < parts; n++) for (let tries = 1; !(await openPart(e, id, n)); tries++) {
      if (tries === 4) throw new Error(`Part ${n} of a new backup cannot be opened`);
      await new Promise(r => setTimeout(r, 1000));
    }
    await e.DB.prepare("INSERT INTO backups (id, at, parts, bytes, rows, made_by, opened_at, pictures) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?2, ?7)").bind(id, at, parts, bytes, rows, by, files.length).run();
  } catch (error) {
    await remove(e, id, parts).catch(() => {});
    throw error;
  }
  return { id, at, parts, bytes, rows, files: files.length };
}

// Opening proves that a part is whole and that today's key fits: one changed byte and it stays shut.
async function openPart(e: CloudflareEnv, id: string, part: number) {
  const master = masterKey(e), data = await get(e, `backups/${id}/${part}`);
  return master && data ? unseal(new Uint8Array(data), master, `backup ${id} ${part}`) : null;
}

export async function readBackup(e: CloudflareEnv, id: string, part: number) {
  const open = await openPart(e, id, part);
  return open && squeeze(open as BufferSource, "gunzip");
}

// Every six hours: opens the first part of the newest backup, and another one in turn. The health check reads when this last worked.
export async function checkBackup(e: CloudflareEnv) {
  const b = await e.DB.prepare("SELECT id, parts, opened_at FROM backups ORDER BY at DESC LIMIT 1").first<{ id: string; parts: number; opened_at: number | null }>(), hour = Math.floor(Date.now() / 3600_000);
  if (!b || Date.now() / 1000 - (b.opened_at ?? 0) < 5.5 * 3600) return;
  for (const n of new Set([0, Math.floor(hour / 6) % b.parts])) if (!(await openPart(e, b.id, n))) return console.error(`Part ${n} of the newest backup, ${b.id}, cannot be opened`);
  await e.DB.prepare("UPDATE backups SET opened_at = ? WHERE id = ?").bind(Math.floor(Date.now() / 1000), b.id).run();
}

export async function dropBackup(e: CloudflareEnv, b: { id: string; parts: number }) {
  await remove(e, b.id, b.parts);
  await e.DB.prepare("DELETE FROM backups WHERE id = ?").bind(b.id).run();
}

// Once a day: a fresh backup, and the ones older than a month are removed.
export async function dailyBackup(e: CloudflareEnv) {
  const t = Math.floor(Date.now() / 1000), last = await e.DB.prepare("SELECT MAX(at) AS at FROM backups WHERE made_by = ''").first<{ at: number | null }>();
  if (t - (last?.at ?? 0) < 23.5 * 3600 || !masterKey(e)) return;
  await makeBackup(e, "");
  for (const b of (await e.DB.prepare("SELECT id, parts FROM backups WHERE at < ? LIMIT 20").bind(t - KEEP_DAYS * 86400).all<{ id: string; parts: number }>()).results) await dropBackup(e, b);
}
