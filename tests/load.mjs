// A crowd on this computer: visitors, searches, people editing with autosave, publishing and AI apps, on a full-size database.
// Never point it at the live site. It starts its own copy of the last build (npx opennextjs-cloudflare build in apps/web),
// with a new database and made-up people, and removes both. Fails over 0.1% errors, public pages over 300 ms or saves over
// 800 ms for one in twenty, or when a save is lost.
// Usage: node tests/load.mjs <requests a second> <seconds> [accounts] [projects] [copies of the site]
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { fill } from "./made-up-site.mjs";

const rate = Number(process.argv[2] ?? 10), seconds = Number(process.argv[3] ?? 60), accounts = Number(process.argv[4] ?? 100_000), projects = Number(process.argv[5] ?? 50_000), copies = Number(process.argv[6] ?? 3);
const PORT = 8000 + (process.pid % 700), BASE = `http://localhost:${PORT}`, web = new URL("../apps/web/", import.meta.url).pathname, dir = fs.mkdtempSync(path.join(os.tmpdir(), "epixo-load-")), app = path.join(dir, "web");
const hash = t => createHash("sha256").update(t).digest("hex"), pick = l => l[Math.floor(Math.random() * l.length)], wait = ms => new Promise(r => setTimeout(r, ms));
const quiet = { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" };
const servers = [];
try {
  // A copy, so work on the site can go on while this runs.
  fs.cpSync(web, app, { recursive: true, filter: f => !["node_modules", ".next", ".wrangler", ".dev.vars"].includes(path.relative(web, f).split(path.sep)[0]) });
  fs.symlinkSync(path.join(web, "node_modules"), path.join(app, "node_modules"));
  fs.copyFileSync(new URL("load-worker.ts", import.meta.url), path.join(app, "load-worker.ts"));
  fs.writeFileSync(path.join(app, "wrangler.jsonc"), fs.readFileSync(path.join(app, "wrangler.jsonc"), "utf8").replace('"main": "worker.ts"', '"main": "load-worker.ts"').replace(/"SITE_URL": "[^"]*"/, `"SITE_URL": "${BASE}", "DATA_KEY": "${"made-up-key-for-the-load-test".padEnd(44, "0")}"`).replace('"SIGN_IN": "owner"', '"SIGN_IN": "open"').replace('"DATABASE_MB": "500"', '"DATABASE_MB": "10000"'));
  const run = (...a) => execFileSync("npx", ["wrangler", ...a], { cwd: app, env: quiet, stdio: "pipe" });
  run("d1", "migrations", "apply", "epixo", "--local");
  const store = path.join(app, ".wrangler/state/v3/d1/miniflare-D1DatabaseObject"), file = fs.readdirSync(store).filter(f => f.endsWith(".sqlite") && !f.startsWith("metadata"));
  if (file.length !== 1) throw new Error(`which database? ${file}`);
  const db = new DatabaseSync(path.join(store, file[0]));
  fill(db, accounts, projects);
  // Ranked, as the hourly job does it.
  db.exec(/UPDATE posts SET hot = [^;]+;/.exec(fs.readFileSync(path.join(app, "migrations/0015_fast_lists.sql"), "utf8"))[0]);
  // People who work in the editor, each signed in, and some with an AI app.
  const people = Array.from({ length: Math.max(40, Math.ceil(rate * 6)) }, (_, i) => ({ id: `u${i * 3 + 3}`, token: `load${String(i).padStart(6, "0")}`.padEnd(40, "x"), app: `epx_${String(i).padStart(40, "a")}`, pid: `loadproject${i}`, rev: 0, n: 0, ip: `10.1.${i >> 8}.${i & 255}`, free: true, shots: 0 }));
  const later = Math.floor(Date.now() / 1000) + 30 * 86400;
  db.exec("BEGIN");
  for (const p of people) {
    db.prepare("UPDATE users SET suspended_at = NULL WHERE id = ?").run(p.id);
    db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(hash(p.token), p.id, later);
    db.prepare("INSERT INTO ai_connections (id, token_hash, user_id, label, created_at) VALUES (?, ?, ?, 'load', 1)").run(p.pid, hash(p.app), p.id);
  }
  db.exec("COMMIT");
  const handles = db.prepare("SELECT handle FROM users WHERE made_posts > 0 AND suspended_at IS NULL LIMIT 3000").all().map(u => u.handle);
  db.exec("PRAGMA journal_mode = WAL");
  db.close();

  // Started without Wrangler's development server, which costs more than most of our pages.
  run("deploy", "--dry-run", "--outdir", "built");
  fs.writeFileSync(path.join(app, "start.mjs"), `
    import fs from "node:fs"; import path from "node:path"; import { Miniflare, convertV4MiniflareOptions as options } from "miniflare"; import { unstable_getMiniflareWorkerOptions as read } from "wrangler";
    const { workerOptions } = read("wrangler.jsonc"), kinds = { ".js": "ESModule", ".mjs": "ESModule", ".wasm": "CompiledWasm", ".bin": "Data", ".txt": "Text", ".html": "Text" };
    const files = fs.readdirSync("built", { recursive: true }).filter(f => kinds[path.extname(f)]).sort((a, b) => (b === "load-worker.js") - (a === "load-worker.js"));
    await new Miniflare({ ...options({ port: Number(process.argv[2]), workers: [{ ...workerOptions, bindings: { ...workerOptions.bindings, SITE_URL: "http://localhost:" + process.argv[2] }, name: "site", modulesRoot: "built", modules: files.map(f => ({ type: kinds[path.extname(f)], path: "built/" + f })), assets: { directory: ".open-next/assets", binding: "ASSETS", routerConfig: { has_user_worker: true } } }] }), resourcePersistencePath: ".wrangler/state/v3", isolatedResourcePersistencePath: ".wrangler/own" + process.argv[2], unsafeEnableSharedStorage: true, enableDevRegistry: true }).ready;
  `);
  // Several copies with one database, as Cloudflare starts more of them when more people come.
  const log = fs.openSync(path.join(dir, "log"), "a"), up = async port => (await fetch(`http://localhost:${port}/api/health`).catch(() => null))?.status;
  for (let i = 0; i < copies; i++) {
    const s = spawn("node", ["--no-warnings", "start.mjs", String(PORT + i)], { cwd: app, env: { ...quiet, WRANGLER_REGISTRY_PATH: path.join(dir, "registry"), MINIFLARE_REGISTRY_PATH: path.join(dir, "registry") }, detached: true, stdio: ["ignore", log, log] });
    servers.push(s);
    for (let n = 0; !(await up(PORT + i)); n++) { if (n > 90 || s.exitCode !== null) throw new Error("the site did not start:\n" + fs.readFileSync(path.join(dir, "log"), "utf8").slice(-3000)); await wait(500); }
  }

  // The processor time of the site and everything it started, in milliseconds.
  const tick = 1000 / Number(execFileSync("getconf", ["CLK_TCK"]));
  const cpu = () => fs.readdirSync("/proc").filter(p => /^\d+$/.test(p)).reduce((n, p) => { try { const s = fs.readFileSync(`/proc/${p}/stat`, "utf8"), f = s.slice(s.lastIndexOf(")") + 2).split(" "); return servers.some(s => s.pid === Number(f[2])) && /workerd/.test(s) ? n + (Number(f[11]) + Number(f[12])) * tick : n; } catch { return n; } }, 0);

  const memory = () => Math.round(execFileSync("ps", ["-eo", "pgid,rss,comm"]).toString().split("\n").map(l => l.trim().split(/\s+/)).filter(([g, , c]) => c === "workerd" && servers.some(s => s.pid === Number(g))).reduce((n, [, kb]) => n + Number(kb), 0) / 1024);
  const got = {}, faults = new Map();
  let inFlight = 0, most = 0, turn = 0;
  async function ask(kind, url, { method = "GET", as, ip, body, headers = {}, fine = [200] } = {}) {
    const t = performance.now(); most = Math.max(most, ++inFlight);
    let status = 0, text = "", res;
    try {
      const one = `http://localhost:${PORT + (turn++ % copies)}`;
      res = await fetch(one + url, { method, body, redirect: "manual", signal: AbortSignal.timeout(30_000), headers: { "x-visitor": ip ?? as?.ip ?? `10.${2 + Math.floor(Math.random() * 200)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`, origin: one, ...(as && { cookie: `epx_session=${as.token}; epx_in=1` }), ...headers } });
      status = res.status; text = await res.text();
    } catch (e) { text = String(e.name); } finally { inFlight--; }
    const ok = fine.includes(status), [, dbMs = 0] = (res?.headers.get("x-took") ?? "").split(" ").map(Number);
    // The whole answer, read to its end. Nothing travels far on one computer, so this is the time at the server.
    (got[kind] ??= []).push({ ms: performance.now() - t, db: dbMs, ok, at: performance.now() });
    if (!ok) { const why = `${kind} ${method} ${url.replace(/epx_\w+/, "…")} answered ${status} ${text.slice(0, 120)}`; faults.set(why, (faults.get(why) ?? 0) + 1); }
    return { status, text, res };
  }
  const page = { accept: "text/html" }, core = createRequire(import.meta.url)("../apps/editor/core.js"), design = core.defaultProject(), WORDS = "clock weather battery charger solar garden music player heart rate thermostat radar compass speed gauge kitchen timer printer aquarium calendar".split(" ");
  // Popular projects are opened far more often than the rest.
  const some = n => Math.floor(n * Math.random() ** 5);
  const visit = () => ask("Public pages", pick(["/", "/community", "/community", "/community?sort=new", "/community?sort=top", "/makers", "/templates", "/boards", "/library", "/docs", `/u/${handles[some(handles.length)]}`, `/community/post${some(projects)}`, `/community/post${some(projects)}`, `/community/post${some(projects)}`, "/community?brand=Brand%203"]), { headers: page, fine: [200, 404] });
  const search = () => ask("Searches", `/community?q=${encodeURIComponent(pick([pick(WORDS), `${pick(WORDS)} ${pick(WORDS)}`, String(Math.floor(Math.random() * 1000)), pick(WORDS).slice(0, 3)]))}`, { headers: page });
  const idle = () => { const l = people.filter(p => p.free); return l.length ? pick(l) : null; };
  async function withPerson(fn) { const p = idle(); if (!p) return; p.free = false; try { await fn(p); } finally { p.free = true; } }
  const save = () => withPerson(async p => {
    const next = p.n + 1, r = await ask("Saves", `/api/projects/${p.pid}`, { method: "PUT", as: p, body: JSON.stringify({ ...design, pid: p.pid, name: `Save ${next}` }), headers: { "x-rev": String(p.rev), "x-save-key": `${p.pid}-${next}`, "x-last-key": `${p.pid}-${p.n}`, "content-type": "application/json" } });
    if (r.status === 200) { p.rev = JSON.parse(r.text).rev; p.n = next; }
  });
  const png = fs.readFileSync(path.join(web, "public/designs/motion/activity-watch-1.png"));
  const publish = () => withPerson(async p => {
    if (!p.rev || p.shots >= 8) return;
    p.shots++;
    const f = new FormData();
    f.append("title", `Load ${p.pid}`); f.append("images", new Blob([png], { type: "image/png" }), "a.png");
    await ask("Publishing", `/api/projects/${p.pid}/publish`, { method: "POST", as: p, body: f });
  });
  const robot = () => withPerson(async p => { if (p.rev) await ask("AI apps", `/api/mcp/${p.app}`, { method: "POST", ip: "10.0.0.7", body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "list_projects", arguments: {} } }), headers: { "content-type": "application/json", accept: "application/json, text/event-stream" } }); });
  const signedIn = () => withPerson(async p => { await ask("Signed in", pick([`/api/posts/post${some(projects)}/me`, "/api/me", "/api/projects", "/community?sort=following", "/dashboard"]), { as: p, headers: page, fine: [200, 404] }); });
  const MIX = [[45, visit], [10, search], [27, save], [2, publish], [6, robot], [10, signedIn]];

  // The first of everything, which nobody waits for on a site that is already up.
  for (let i = 0; i < 6; i++) await Promise.all(MIX.map(([, f]) => f()));
  for (const k in got) delete got[k];
  const start = performance.now(), cpuAtStart = cpu(), jobs = new Set();
  let said = start;
  while (performance.now() - start < seconds * 1000) {
    let n = Math.random() * 100;
    const job = MIX.find(([share]) => (n -= share) < 0)[1]().finally(() => jobs.delete(job));
    jobs.add(job);
    await wait(-Math.log(1 - Math.random()) * 1000 / rate);
    if (performance.now() - said > 600_000) { said = performance.now(); const l = Object.values(got).flat(); console.log(`${Math.round((said - start) / 60_000)} minutes: ${l.length} requests, ${l.filter(x => !x.ok).length} errors, ${memory()} MB of memory`); }
  }
  await Promise.all(jobs);
  const spent = cpu() - cpuAtStart, lasted = (performance.now() - start) / 1000, all = Object.values(got).flat();

  // Nothing that was said to be saved may be missing.
  let lost = 0;
  for (const p of people.filter(p => p.n)) { const r = await (await fetch(`${BASE}/api/projects/${p.pid}`, { headers: { "x-visitor": p.ip, cookie: `epx_session=${p.token}` } })).json().catch(() => ({})); if (Number(/^Save (\d+)$/.exec(r.name)?.[1] ?? 0) < p.n) lost++; }
  const at = (l, q) => l[Math.min(l.length - 1, Math.floor(l.length * q))] ?? 0, row = (name, l) => { const ms = l.map(x => x.ms).sort((a, b) => a - b), d = l.map(x => x.db).sort((a, b) => a - b); console.log(`${name.padEnd(14)} ${String(l.length).padStart(7)} ${[at(ms, .5), at(ms, .95), at(ms, .99)].map(v => v.toFixed(0).padStart(6)).join(" ")} ${[at(d, .5), at(d, .95)].map(v => v.toFixed(1).padStart(7)).join(" ")} ${String(l.filter(x => !x.ok).length).padStart(7)}`); };
  console.log(`${(all.length / lasted).toFixed(1)} requests a second for ${lasted.toFixed(0)} s, ${people.length} people signed in, at most ${most} at once. ${(spent / all.length).toFixed(1)} ms of processor time each.`);
  console.log(`${"".padEnd(14)}   count  median   95%    99%   db med  db 95%  errors`);
  for (const [name, l] of Object.entries(got)) row(name, l);
  row("Everything", all);
  const bad = all.filter(x => !x.ok).length / all.length, p95 = n => at((got[n] ?? []).map(x => x.ms).sort((a, b) => a - b), .95), wrong = [];
  if (seconds >= 1200) { const half = start + lasted * 500, part = f => at(all.filter(f).map(x => x.ms).sort((a, b) => a - b), .95); console.log(`The first half: ${part(x => x.at < half).toFixed(0)} ms for one in twenty, the second: ${part(x => x.at >= half).toFixed(0)} ms.`); }
  if (bad > 0.001) wrong.push(`${(bad * 100).toFixed(2)}% errors`);
  if (p95("Public pages") > 300) wrong.push("public pages are slow");
  if (p95("Saves") > 800) wrong.push("saves are slow");
  if (lost) wrong.push(`${lost} projects lost a save`);
  if (faults.size) console.log(fs.readFileSync(path.join(dir, "log"), "utf8").slice(-1500));
  if (process.env.QUESTIONS) {
    const sum = new Map();
    for (let i = 0; i < copies; i++) for (const [sql, q] of await (await fetch(`http://localhost:${PORT + i}/questions`)).json()) { const s = sum.get(sql) ?? { ms: 0, n: 0 }; sum.set(sql, { ms: s.ms + q.ms, n: s.n + q.n }); }
    for (const [sql, q] of [...sum].sort((a, b) => b[1].ms - a[1].ms).slice(0, 14)) console.log(`${q.ms.toFixed(0).padStart(6)} ms in ${String(q.n).padStart(5)}, ${(q.ms / q.n).toFixed(1).padStart(6)} each: ${sql.replace(/\s+/g, " ").replace(/^SELECT .{160,}?( FROM (?!users WHERE id = p))/, "SELECT …$1").slice(0, 420)}`);
  }
  for (const [why, n] of [...faults].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`${n} times: ${why}`);
  console.log(wrong.length ? `Not good enough: ${wrong.join(", ")}` : "No save was lost, and everything was fast enough.");
  process.exitCode = wrong.length ? 1 : 0;
} finally {
  for (const s of servers) try { process.kill(-s.pid); } catch {}
  await wait(1000);
  fs.rmSync(dir, { recursive: true, force: true });
}
