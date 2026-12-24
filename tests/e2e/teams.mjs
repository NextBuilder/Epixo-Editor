// Who may do what with team projects and libraries, checked against a running site with test sign-in.
// Usage: BASE=http://localhost:8787 node tests/e2e/teams.mjs
import { createRequire } from "node:module";

const E = createRequire(import.meta.url)("../../apps/editor/core.js");
const ROUND = E.BOARDS.find(b => b.id === "waveshare-esp32-s3-touch-amoled-1-75");
const BASE = process.env.BASE || "http://localhost:8787", run = Date.now().toString(36);
let failed = 0;
const check = (name, ok, got) => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(got)}`}`); };

async function person(as) {
  const r = await fetch(`${BASE}/api/auth/dev?as=${as}&next=/`, { redirect: "manual" }), cookie = r.headers.get("set-cookie")?.split(";")[0];
  if (!cookie) throw new Error(`test sign-in answered ${r.status}`);
  const call = async (method, path, body, headers = {}) => {
    const r = await fetch(BASE + path, { method, headers: { cookie, origin: BASE, "content-type": "application/json", ...headers }, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
    const text = await r.text(); let data = text; try { data = JSON.parse(text); } catch {}
    return { status: r.status, data, rev: r.headers.get("x-rev"), edit: r.headers.get("x-can-edit") };
  };
  return { call, handle: (await call("GET", "/api/me")).data.user.handle };
}
const project = (id, name) => { const p = E.blank(ROUND); p.name = name; p.pid = id; const s = E.mkScreen(p, "Home"); s.widgets.push(E.mkW(p, "label", { text: name })); p.cur = s.id; return JSON.stringify(p); };

const [ann, ben, vic, out] = [await person("owner"), await person("editor"), await person("viewer"), await person("guest")];
if (new Set([ann, ben, vic, out].map(p => p.handle)).size !== 4) throw new Error("test sign-in gave the same person twice");
const st = r => r.status;
const save = (who, id, name, rev, key = "", last = "") => who.call("PUT", `/api/projects/${id}`, project(id, name), { "x-rev": String(rev), "x-save-key": key, "x-last-key": last });
const P = `team1${run}`, Q = `team2${run}`;

check("a new project saves", (await save(ann, P, "One", 0)).data.rev === 1);
const team = (await ann.call("POST", "/api/teams", { name: `Lab ${run}` })).data.id;
check("a team needs a real name", st(await ann.call("POST", "/api/teams", { name: "\u2705 " })) === 400);
check("strangers cannot open the project", st(await ben.call("GET", `/api/projects/${P}`)) === 404);
check("strangers cannot invite", st(await out.call("POST", `/api/teams/${team}/members`, { handle: out.handle, role: "owner" })) === 403);
check("strangers cannot join without an invitation", st(await out.call("POST", `/api/teams/${team}/join`)) === 404);
check("an owner invites an editor and a viewer", st(await ann.call("POST", `/api/teams/${team}/members`, { handle: "@" + ben.handle, role: "editor" })) === 200 && st(await ann.call("POST", `/api/teams/${team}/members`, { handle: vic.handle, role: "viewer" })) === 200);
check("sharing a project with the team", st(await ann.call("PATCH", `/api/projects/${P}`, { team })) === 200);
check("an invitation alone gives no access", st(await ben.call("GET", `/api/projects/${P}`)) === 404 && st(await ben.call("GET", `/teams/${team}`)) === 404);
check("the invitation is announced", (await ben.call("GET", "/api/me")).data.invites >= 1);
await ben.call("POST", `/api/teams/${team}/join`); await vic.call("POST", `/api/teams/${team}/join`);

const seen = await ben.call("GET", `/api/projects/${P}`), viewed = await vic.call("GET", `/api/projects/${P}`);
check("an editor opens it and may change it", seen.status === 200 && seen.edit === "1" && seen.rev === "1", seen);
check("a viewer opens it and may not", viewed.status === 200 && viewed.edit === "0", viewed);
check("an outsider still sees nothing", st(await out.call("GET", `/api/projects/${P}`)) === 404 && st(await out.call("GET", `/api/projects/${P}/rev`)) === 404 && !(await out.call("GET", "/api/projects")).data.projects.some(p => p.id === P));
check("an editor saves", (await save(ben, P, "Ben", 1, "k1")).data.rev === 2);
check("an old version cannot be saved over a new one", st(await save(ann, P, "Old", 1)) === 409 && st(await save(ann, P, "Old", 0)) === 409);
check("a save whose answer got lost is not a conflict", (await save(ben, P, "Ben 2", 1, "k2", "k1")).data.rev === 3);
check("a viewer cannot save", st(await save(vic, P, "Vic", 3)) === 403);
check("an outsider cannot save", st(await save(out, P, "Out", 3)) === 403);
check("teammates hear who changed it", (await ann.call("GET", `/api/projects/${P}/rev`)).data.saver?.length > 0);
check("two saves at once: exactly one wins", (await Promise.all([save(ann, P, "A", 3), save(ben, P, "B", 3)])).map(st).sort().join() === "200,409");
check("only the maker deletes, publishes and shares", st(await ben.call("DELETE", `/api/projects/${P}`)) === 403 && st(await ben.call("POST", `/api/projects/${P}/publish`)) === 403 && st(await ben.call("PATCH", `/api/projects/${P}`, { team: null })) === 403);
check("nobody shares into a team they are not in", await (async () => { await save(out, Q, "Q", 0); return st(await out.call("PATCH", `/api/projects/${Q}`, { team })) === 403; })());

await (async () => {
  const p = JSON.parse(project(P, "x")), json = JSON.stringify(E.makePart(p, p.screens[0].widgets, "Label"));
  const made = await ben.call("POST", "/api/parts", { name: "Label", team, part: json }), own = await ben.call("POST", "/api/parts", { name: "Mine", part: json });
  check("an editor adds to the team library", made.status === 200, made);
  check("a viewer cannot add", st(await vic.call("POST", "/api/parts", { name: "No", team, part: json })) === 403);
  check("an outsider cannot add or read", st(await out.call("POST", "/api/parts", { name: "No", team, part: json })) === 403 && st(await out.call("GET", `/api/parts/${made.data.id}`)) === 404);
  check("a viewer uses it, and cannot delete it", st(await vic.call("GET", `/api/parts/${made.data.id}`)) === 200 && st(await vic.call("DELETE", `/api/parts/${made.data.id}`)) === 403);
  check("a personal library stays personal", st(await ann.call("GET", `/api/parts/${own.data.id}`)) === 404 && !(await ann.call("GET", "/api/parts")).data.parts.some(x => x.id === own.data.id));
  const evil = JSON.parse(json); evil.screens[0].widgets[0].text = "ok"; evil.screens[0].widgets[0].hack = "<img onerror=x>"; evil.screens[0].widgets[0].fg = "red;}";
  const kept = await ben.call("POST", "/api/parts", { name: "Evil", team, part: JSON.stringify(evil) });
  check("parts are cleaned before they are kept", !/hack|onerror|red;/.test(JSON.stringify((await vic.call("GET", `/api/parts/${kept.data.id}`)).data)));
  check("nonsense is refused", st(await ben.call("POST", "/api/parts", { name: "x", part: "{}" })) === 400 && st(await ben.call("POST", "/api/parts", { name: "x", part: "[" })) === 400);
})();

check("editors cannot manage people", st(await ben.call("PATCH", `/api/teams/${team}/members`, { handle: vic.handle, role: "editor" })) === 403 && st(await ben.call("DELETE", `/api/teams/${team}/members`, { handle: vic.handle })) === 403 && st(await ben.call("PATCH", `/api/teams/${team}`, { name: "Mine now" })) === 403 && st(await ben.call("DELETE", `/api/teams/${team}`)) === 403);
check("the last owner cannot leave or step down", st(await ann.call("DELETE", `/api/teams/${team}/members`, { handle: ann.handle })) === 400 && st(await ann.call("PATCH", `/api/teams/${team}/members`, { handle: ann.handle, role: "viewer" })) === 400);
check("other sites cannot act for a member", st(await ann.call("DELETE", `/api/teams/${team}`, undefined, { origin: "https://evil.example" })) === 403);

await save(ben, Q + "b", "Ben's", 0); await ben.call("PATCH", `/api/projects/${Q}b`, { team });
check("removing someone", st(await ann.call("DELETE", `/api/teams/${team}/members`, { handle: ben.handle })) === 200);
const bens = (await ben.call("GET", "/api/projects")).data.projects, anns = (await ann.call("GET", "/api/projects")).data.projects;
check("they lose the team's projects and keep a copy of their own", !bens.some(p => p.id === P || p.id === Q + "b") && bens.some(p => p.id.startsWith(Q + "b") && p.mine), bens.map(p => p.id));
check("the team keeps what they shared", anns.some(p => p.id === Q + "b" && p.team_id === team));
check("and they can no longer open the library", !(await ben.call("GET", "/api/parts")).data.parts.some(p => p.team_id === team));

await ann.call("PATCH", `/api/teams/${team}/members`, { handle: vic.handle, role: "editor" });
await save(vic, Q + "v", "Vic's", 0); await vic.call("PATCH", `/api/projects/${Q}v`, { team });
check("deleting an account hands its shared work and the team to a teammate", st(await ann.call("DELETE", "/api/me", { confirm: ann.handle })) === 200 && (await vic.call("GET", `/api/projects/${P}`)).edit === "1" && (await vic.call("PATCH", `/api/teams/${team}`, { name: "Vic's lab" })).status === 200);
check("deleting the team gives projects back to their makers only", st(await vic.call("DELETE", `/api/teams/${team}`)) === 200 && (await vic.call("GET", "/api/projects")).data.projects.some(p => p.id === Q + "v" && !p.team_id) && st(await vic.call("GET", `/teams/${team}`)) === 404);

for (const p of [ben, vic, out]) await p.call("DELETE", "/api/me", { confirm: p.handle });
console.log(failed ? `\n${failed} team checks failed` : "\nAll team checks passed");
process.exit(failed ? 1 : 0);
