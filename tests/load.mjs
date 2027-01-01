// A crowd on this computer: visitors, searches, people editing with autosave, publishing and AI apps, on a full-size database.
// Never point it at the live site. It starts its own copy of the last build (npx opennextjs-cloudflare build in apps/web),
// with a new database and made-up people, and removes both. Fails over 0.1% errors, public pages over 300 ms or saves over
// 800 ms for one in twenty, or when a save is lost.
// Usage: node tests/load.mjs <requests a second> <seconds> [accounts] [projects] [copies of the site]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { siteCopy, wait } from "./site-copy.mjs";

const rate = Number(process.argv[2] ?? 10), seconds = Number(process.argv[3] ?? 60), accounts = Number(process.argv[4] ?? 100_000), projects = Number(process.argv[5] ?? 50_000), copies = Number(process.argv[6] ?? 3);
const PORT = 8000 + (process.pid % 700), BASE = `http://localhost:${PORT}`, web = new URL("../apps/web/", import.meta.url).pathname, pick = l => l[Math.floor(Math.random() * l.length)];
const site = siteCopy({ accounts, projects, signedIn: Math.max(40, Math.ceil(rate * 6)) }), { people, handles, cpu, memory } = site;
try {
  // Several copies with one database, as Cloudflare starts more of them when more people come.
  for (let i = 0; i < copies; i++) await site.start(PORT + i);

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
  if (faults.size) console.log(site.log().slice(-1500));
  if (process.env.QUESTIONS) {
    const sum = new Map();
    for (let i = 0; i < copies; i++) for (const [sql, q] of await (await fetch(`http://localhost:${PORT + i}/questions`)).json()) { const s = sum.get(sql) ?? { ms: 0, n: 0 }; sum.set(sql, { ms: s.ms + q.ms, n: s.n + q.n }); }
    for (const [sql, q] of [...sum].sort((a, b) => b[1].ms - a[1].ms).slice(0, 14)) console.log(`${q.ms.toFixed(0).padStart(6)} ms in ${String(q.n).padStart(5)}, ${(q.ms / q.n).toFixed(1).padStart(6)} each: ${sql.replace(/\s+/g, " ").replace(/^SELECT .{160,}?( FROM (?!users WHERE id = p))/, "SELECT …$1").slice(0, 420)}`);
  }
  for (const [why, n] of [...faults].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`${n} times: ${why}`);
  console.log(wrong.length ? `Not good enough: ${wrong.join(", ")}` : "No save was lost, and everything was fast enough.");
  process.exitCode = wrong.length ? 1 : 0;
} finally {
  await site.close();
}
