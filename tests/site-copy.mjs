// A copy of the last build (npx opennextjs-cloudflare build in apps/web) with a new database and made-up people, for
// tests/load.mjs and tests/cost.mjs. It runs on this computer only and is removed at the end.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fill } from "./made-up-site.mjs";

export const wait = ms => new Promise(r => setTimeout(r, ms));
const hash = t => createHash("sha256").update(t).digest("hex"), tick = 1000 / Number(execFileSync("getconf", ["CLK_TCK"]));

export function siteCopy({ accounts, projects, signedIn }) {
  const web = new URL("../apps/web/", import.meta.url).pathname, dir = fs.mkdtempSync(path.join(os.tmpdir(), "epixo-copy-")), app = path.join(dir, "web"), servers = [];
  const quiet = { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" }, log = path.join(dir, "log");
  const close = async () => {
    for (const s of servers) try { process.kill(-s.pid); } catch {}
    await wait(1000);
    fs.rmSync(dir, { recursive: true, force: true });
  };
  try {
    fs.cpSync(web, app, { recursive: true, filter: f => !["node_modules", ".next", ".wrangler", ".dev.vars"].includes(path.relative(web, f).split(path.sep)[0]) });
    fs.symlinkSync(path.join(web, "node_modules"), path.join(app, "node_modules"));
    fs.copyFileSync(new URL("load-worker.ts", import.meta.url), path.join(app, "load-worker.ts"));
    fs.writeFileSync(path.join(app, "wrangler.jsonc"), fs.readFileSync(path.join(app, "wrangler.jsonc"), "utf8").replace('"main": "worker.ts"', '"main": "load-worker.ts"').replace(/"SITE_URL": "[^"]*"/, `"SITE_URL": "http://localhost", "DATA_KEY": "${"made-up-key-for-the-load-test".padEnd(44, "0")}"`).replace('"SIGN_IN": "owner"', '"SIGN_IN": "open"').replace('"DATABASE_MB": "500"', '"DATABASE_MB": "10000"'));
    // Publishing puts the pages made at build time among the site's files.
    fs.cpSync(path.join(app, ".open-next/cache"), path.join(app, ".open-next/assets/cdn-cgi/_next_cache"), { recursive: true });
    const run = (...a) => execFileSync("npx", ["wrangler", ...a], { cwd: app, env: quiet, stdio: "pipe" });
    run("d1", "migrations", "apply", "epixo", "--local");
    const store = path.join(app, ".wrangler/state/v3/d1/miniflare-D1DatabaseObject"), file = fs.readdirSync(store).filter(f => f.endsWith(".sqlite") && !f.startsWith("metadata"));
    if (file.length !== 1) throw new Error(`which database? ${file}`);
    const db = new DatabaseSync(path.join(store, file[0]));
    fill(db, accounts, projects);
    // Ranked, as the hourly job does it.
    db.exec(/UPDATE posts SET hot = [^;]+;/.exec(fs.readFileSync(path.join(app, "migrations/0015_fast_lists.sql"), "utf8"))[0]);
    // People who work in the editor, each signed in, and with an AI app.
    const people = Array.from({ length: signedIn }, (_, i) => ({ id: `u${i * 3 + 3}`, token: `load${String(i).padStart(6, "0")}`.padEnd(40, "x"), app: `epx_${String(i).padStart(40, "a")}`, pid: `loadproject${i}`, rev: 0, n: 0, ip: `10.1.${i >> 8}.${i & 255}`, free: true, shots: 0 }));
    const later = Math.floor(Date.now() / 1000) + 30 * 86400;
    db.exec("BEGIN");
    for (const p of people) {
      db.prepare("UPDATE users SET suspended_at = NULL WHERE id = ?").run(p.id);
      db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(hash(p.token), p.id, later);
      db.prepare("INSERT INTO ai_connections (id, token_hash, user_id, label, created_at) VALUES (?, ?, ?, 'load', 1)").run(p.pid, hash(p.app), p.id);
      db.prepare("INSERT INTO projects (id, owner_id, name, w, h, json, created_at, updated_at) VALUES (?, ?, 'Open now', 1, 1, '{}', 1, 1)").run(`open${p.id}`, p.id);
    }
    db.exec("COMMIT");
    const handles = db.prepare("SELECT handle FROM users WHERE made_posts > 0 AND suspended_at IS NULL LIMIT 3000").all().map(u => u.handle);
    db.exec("PRAGMA journal_mode = WAL");
    db.close();

    // Started without Wrangler's development server, which costs more than most of our pages.
    run("deploy", "--dry-run", "--outdir", "built");
    fs.writeFileSync(path.join(app, "start.mjs"), `
      import fs from "node:fs"; import path from "node:path"; import { Miniflare, convertV4MiniflareOptions as options } from "miniflare"; import { unstable_getMiniflareWorkerOptions as read } from "wrangler";
      const { workerOptions } = read("wrangler.jsonc"), kinds = { ".js": "ESModule", ".mjs": "ESModule", ".wasm": "CompiledWasm", ".bin": "Data", ".txt": "Text", ".html": "Text" }, [, , port, state] = process.argv;
      const kind = f => kinds[path.extname(f)] ?? (f.endsWith("_headers") ? "Text" : undefined), files = fs.readdirSync("built", { recursive: true }).filter(kind).sort((a, b) => (b === "load-worker.js") - (a === "load-worker.js"));
      await new Miniflare({ ...options({ port: Number(port), workers: [{ ...workerOptions, bindings: { ...workerOptions.bindings, SITE_URL: "http://localhost:" + port }, name: "site", modulesRoot: "built", modules: files.map(f => ({ type: kind(f), path: "built/" + f })), assets: { directory: ".open-next/assets", binding: "ASSETS", routerConfig: { has_user_worker: true } } }] }), resourcePersistencePath: state, isolatedResourcePersistencePath: ".wrangler/own" + port, unsafeEnableSharedStorage: true, enableDevRegistry: true }).ready;
    `);

    // The processor time and the memory of some of the copies, with everything they started.
    const parts = list => execFileSync("ps", ["-eo", "pid,pgid,rss,comm"]).toString().split("\n").map(l => l.trim().split(/\s+/)).filter(([, g, , c]) => c === "workerd" && list.some(s => s.pid === Number(g)));
    const cpu = (list = servers) => parts(list).reduce((n, [pid]) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, "utf8"), f = s.slice(s.lastIndexOf(")") + 2).split(" "); return n + (Number(f[11]) + Number(f[12])) * tick; } catch { return n; } }, 0);
    const memory = () => Math.round(parts(servers).reduce((n, [, , kb]) => n + Number(kb), 0) / 1024);

    return {
      people, handles, cpu, memory, close, log: () => fs.readFileSync(log, "utf8"),
      // Starts a copy of the site. Those with the same `group` share one database, as copies on Cloudflare do. Asking whether it
      // is up runs none of our code, so the first request after that is a first request.
      async start(port, group = "") {
        const state = `.wrangler/state${group}/v3`, out = fs.openSync(log, "a"), registry = path.join(dir, "registry" + group);
        if (group && !fs.existsSync(path.join(app, state))) fs.cpSync(path.join(app, ".wrangler/state/v3"), path.join(app, state), { recursive: true });
        const s = spawn("node", ["--no-warnings", "start.mjs", String(port), state], { cwd: app, env: { ...quiet, WRANGLER_REGISTRY_PATH: registry, MINIFLARE_REGISTRY_PATH: registry }, detached: true, stdio: ["ignore", out, out] });
        servers.push(s);
        for (let n = 0; (await fetch(`http://localhost:${port}/up`).catch(() => null))?.status !== 200; n++) {
          if (n > 300 || s.exitCode !== null) throw new Error("the site did not start:\n" + fs.readFileSync(log, "utf8").slice(-3000));
          await wait(150);
        }
        return { port, pid: s.pid, cpu: () => cpu([s]), stop: () => { try { process.kill(-s.pid); } catch {} } };
      },
    };
  } catch (e) { close(); throw e; }
}
