// What one request costs: processor time for the first one in a new copy of the site and for one after that, and the rows it
// reads and writes in the database. The free Cloudflare plan allows 10 ms, 5,000,000 rows read and 100,000 written a day.
// Processor time on this computer is not Cloudflare's, so compare it only with another run here. The totals of the day are not in
// it: they add one or two written rows every twenty seconds at most. Fails when a kind of request writes more rows than MOST
// allows. Needs the last build (npx opennextjs-cloudflare build in apps/web).
// Usage: node --no-warnings tests/cost.mjs [part of a name]
import { createRequire } from "node:module";
import { siteCopy, wait } from "./site-copy.mjs";

const TIMES = 60, LANES = 3, only = process.argv[2] ?? "", html = { accept: "text/html" };
const site = siteCopy({ accounts: 2000, projects: 1000, signedIn: 40 }), { people } = site, core = createRequire(import.meta.url)("../apps/editor/core.js"), design = core.defaultProject();
const as = (p, more) => ({ headers: { cookie: `epx_session=${p.token}; epx_in=1`, "x-visitor": p.ip, ...more } });
let port = 9000 + (process.pid % 500);

// Cloudflare packs answers outside our processor time, and this computer would not, so they are asked for unpacked.
// What to ask, where n counts up from 0. A page that changes with n is one nobody has asked for before.
const KINDS = {
  "Nothing at all": n => ["/up", {}],
  "Home page": n => ["/", { headers: html }],
  "Docs page": n => ["/docs/getting-started", { headers: html }],
  "Templates page": n => ["/templates", { headers: html }],
  "Moving to a docs page": n => ["/docs/getting-started", { headers: { rsc: "1" } }],
  "Display page": n => ["/boards/waveshare-esp32-c3-lcd-0-71", { headers: html }],
  "Community, new to us": n => [`/community?tag=word${n}`, { headers: html }],
  "Community, again": n => ["/community", { headers: html }],
  "Project, new to us": n => [`/community/post${n + 1}`, { headers: html }],
  "Project, again": n => ["/community/post7", { headers: html }],
  "Profile, signed in": n => [`/u/${site.handles[n % 50]}`, as(people[n % 40], html)],
  "My projects": n => ["/dashboard", as(people[n % 40], html)],
  "Who am I": n => ["/api/me", as(people[n % 40])],
  "Me and a project": n => ["/api/posts/post7/me", as(people[n % 40])],
  "Any changes?": n => [`/api/projects/open${people[n % 40].id}/rev`, as(people[n % 40])],
  "New project": n => [`/api/projects/fresh${String(n).padStart(4, "0")}`, save(people[n % 40], 0)],
  "Save": n => ["/api/projects/costproject", save(people[1], n)],
  "Like": n => [`/api/posts/post${n + 1}/like`, { method: "POST", ...as(people[2], { "content-type": "application/json" }), body: JSON.stringify({ on: true }) }],
  "AI app": n => [`/api/mcp/${people[n % 40].app}`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "list_projects", arguments: {} } }) }],
  "Health check": n => ["/api/health", {}],
  "Made-up address": n => [`/nothing-${n}`, { headers: html }],
};
const save = (p, rev) => ({ method: "PUT", ...as(p, { "x-rev": String(rev), "x-save-key": `k${rev + 1}`, "x-last-key": `k${rev}`, "content-type": "application/json" }), body: JSON.stringify({ ...design, name: `Save ${rev}` }) });

// The most rows a request may write. One that is not here may write two.
const MOST = { "New project": 5, "Like": 16 };
const found = [];
async function measure(name, lane) {
  const at = ++port, s = await site.start(at, `-${lane}`), base = `http://localhost:${at}`;
  const ask = async n => {
    const [url, o] = KINDS[name](n), r = await fetch(base + url, { redirect: "manual", ...o, headers: { "accept-encoding": "identity", ...o.headers, ...(o.method && { origin: base }) } });
    await r.arrayBuffer();
    return r.status;
  };
  const rows = async () => (await fetch(base + "/rows")).json();
  const quiet = s.cpu(), first = await ask(0);
  await wait(300);
  const cold = s.cpu() - quiet;
  // The first ten make the code fast, as it is on a busy site.
  for (let n = 1; n <= 10; n++) await ask(n);
  await wait(500);
  const r0 = await rows(), c0 = s.cpu(), status = new Set([first]);
  for (let n = 11; n < 11 + TIMES; n++) status.add(await ask(n));
  const warm = (s.cpu() - c0) / TIMES;
  await wait(500);
  const r1 = await rows();
  s.stop();
  found.push({ name, cold, warm, read: (r1.read - r0.read) / TIMES, written: (r1.written - r0.written) / TIMES, status: [...status].join(" ") });
}
try {
  const names = Object.keys(KINDS).filter(k => k.toLowerCase().match(new RegExp(only, "i"))), todo = [...names];
  await Promise.all(Array.from({ length: LANES }, async (_, lane) => { for (let name; (name = todo.shift()); ) await measure(name, lane); }));
  console.log(`${"".padEnd(22)}  first ms  then ms   read  written  answer`);
  for (const f of names.map(n => found.find(f => f.name === n))) console.log(`${f.name.padEnd(22)} ${f.cold.toFixed(0).padStart(9)} ${f.warm.toFixed(1).padStart(8)} ${f.read.toFixed(1).padStart(6)} ${f.written.toFixed(2).padStart(8)}  ${f.status}`);
  const many = found.filter(f => f.written > (MOST[f.name] ?? 2));
  for (const f of many) console.log(`${f.name} writes ${f.written.toFixed(1)} rows, and ${MOST[f.name] ?? 2} is the most it may`);
  process.exitCode = many.length ? 1 : 0;
} finally { await site.close(); }
