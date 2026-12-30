// Times a backup of a large database: 100,000 accounts, each with a project, or as many as given. Cloudflare stops a
// scheduled job after 15 minutes. Needs about 4 GB of free disk. Usage: node tests/backup-scale.mjs [accounts]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire, registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";

registerHooks({ resolve: (name, from, next) => next(/^\.\/[a-z-]+$/.test(name) && from.parentURL?.includes("/apps/web/src/lib/") ? name + ".ts" : name, from) });
const { makeBackup } = await import("../apps/web/src/lib/backup.ts"), core = createRequire(import.meta.url)("../apps/editor/core.js");
const accounts = Number(process.argv[2] ?? 100_000), dir = fs.mkdtempSync(path.join(os.tmpdir(), "epixo-backup-"));
try {
  const db = new DatabaseSync(path.join(dir, "db")), folder = new URL("../apps/web/migrations/", import.meta.url);
  for (const f of fs.readdirSync(folder).filter(f => f.endsWith(".sql")).sort()) db.exec(fs.readFileSync(new URL(f, folder), "utf8"));
  db.exec("PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF; BEGIN");
  // The average project is about 28 KB, so designs are joined until they reach that.
  const board = core.BOARDS.find(b => b.id === "waveshare-esp32-s3-touch-lcd-4-3"), keys = Object.keys(core.TPL), designs = keys.map((_, i) => {
    const p = core.blank(board);
    for (let n = i; JSON.stringify(p).length < 28_000; n++) core.addTemplate(p, keys[n % keys.length], board.w, board.h, board.round);
    return JSON.stringify(p);
  });
  const user = db.prepare("INSERT INTO users (id, handle, name, bio, headline, created_at) VALUES (?, ?, ?, ?, 'Maker of small displays', 1)"), project = db.prepare("INSERT INTO projects (id, owner_id, name, w, h, json, created_at, updated_at) VALUES (?, ?, 'Panel', 800, 480, ?, 1, 1)");
  for (let i = 0; i < accounts; i++) { user.run(`user${i}`, `maker${i}`, `Maker ${i}`, "I build things. ".repeat(8)); project.run(`p${i}`, `user${i}`, designs[i % designs.length].replaceAll("#1", `#${i % 10}`)); }
  db.exec("COMMIT");
  const size = fs.statSync(path.join(dir, "db")).size;
  let asked = 0, files = 0, most = 0;
  const watch = setInterval(() => { most = Math.max(most, process.memoryUsage().rss); }, 200);
  const step = (sql, ...a) => ({ bind: (...b) => step(sql, ...b), all: async () => { asked++; return { results: db.prepare(sql).all(...a) }; }, run: async () => { asked++; db.prepare(sql).run(...a); } });
  const at = k => path.join(dir, k.replaceAll("/", "-"));
  const MEDIA_KV = { put: async (k, v) => { files++; await fs.promises.writeFile(at(k), v); }, get: async k => { files++; const b = await fs.promises.readFile(at(k)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, delete: async () => {} };
  const from = performance.now(), b = await makeBackup({ DB: { prepare: sql => step(sql) }, MEDIA_KV, DATA_KEY: "k".repeat(64) }, "");
  clearInterval(watch);
  const seconds = (performance.now() - from) / 1000;
  console.log(`${accounts} accounts, database ${(size / 1e9).toFixed(2)} GB: ${b.rows} rows in ${seconds.toFixed(0)} s, ${asked} questions, ${files} file steps, ${b.parts} parts, ${(b.bytes / 1e6).toFixed(0)} MB, largest part ${(Math.max(...Array.from({ length: b.parts }, (_, n) => fs.statSync(at(`backups/${b.id}/${n}`)).size)) / 1e6).toFixed(1)} MB, memory ${(most / 1e6).toFixed(0)} MB`);
  process.exitCode = seconds < 15 * 60 && b.rows === accounts * 2 ? 0 : 1;
} finally { fs.rmSync(dir, { recursive: true }); }
