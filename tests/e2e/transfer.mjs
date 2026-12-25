// Importing project files and handing projects to other people, checked against a running site with test sign-in.
// Usage: BASE=http://localhost:8787 node tests/e2e/transfer.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url), E = require("../../apps/editor/core.js");
const ROUND = E.BOARDS.find(b => b.id === "waveshare-esp32-s3-touch-amoled-1-75");
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright")); }
const BASE = process.env.BASE || "http://localhost:8787", run = Date.now().toString(36);
let failed = 0;
const check = (name, ok, got) => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(got)}`}`); };

const browser = await chromium.launch();
async function person(as) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage();
  page.on("pageerror", e => check(`no page errors for ${as}`, false, e.message));
  await page.goto(`${BASE}/api/auth/dev?as=${as}&next=/privacy`);
  const call = async (method, path, data, headers = {}) => {
    const r = await ctx.request.fetch(BASE + path, { method, headers: { origin: BASE, "content-type": "application/json", ...headers }, data: data === undefined ? undefined : typeof data === "string" ? data : JSON.stringify(data) });
    const text = await r.text(); let body = text; try { body = JSON.parse(text); } catch {}
    return { status: r.status(), data: body };
  };
  return { ctx, page, call, handle: (await call("GET", "/api/me")).data.user.handle };
}
const project = name => { const p = E.blank(ROUND); p.name = name; const s = E.mkScreen(p, "Home"); s.widgets.push(E.mkW(p, "label", { text: name })); p.cur = s.id; return p; };
const st = r => r.status, list = async who => (await who.call("GET", "/api/projects")).data.projects;

const [ann, ben, cat] = [await person("owner"), await person("editor"), await person("guest")];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "epixo-"));
const file = (name, data) => { const f = path.join(dir, name); fs.writeFileSync(f, typeof data === "string" ? data : JSON.stringify(data)); return f; };
const evil = project(`Evil ${run}`); evil.screens[0].widgets[0].hack = "<img onerror=x>";

const pick = async files => { await ann.page.goto(BASE + "/dashboard"); await ann.page.waitForLoadState("networkidle"); await ann.page.getByLabel("Epixo project files").setInputFiles(files); };
await pick([file("one.epixo.json", project(`One ${run}`)), file("two.epixo.json", evil)]);
await ann.page.getByText(`One ${run}`).first().waitFor({ timeout: 20000 });
let mine = await list(ann);
const one = mine.find(p => p.name === `One ${run}`), two = mine.find(p => p.name === `Evil ${run}`);
check("two project files import together", !!one && !!two, mine);
check("an imported project is cleaned", !/hack|onerror/.test(JSON.stringify((await ann.call("GET", `/api/projects/${two.id}`)).data)));
await pick([file("all.json", { projects: [{ name: "x", json: project(`Three ${run}`) }] })]);
await ann.page.getByText(`Three ${run}`).first().waitFor({ timeout: 20000 });
check("the file from Settings imports too", (await list(ann)).some(p => p.name === `Three ${run}`));
await pick([file("notes.json", { hello: 1 }), file("broken.json", "{")]);
await ann.page.getByRole("alert").filter({ hasText: "not Epixo projects" }).waitFor({ timeout: 20000 });
check("other files are refused in plain words", true);

const url = `/api/projects/${one.id}/transfer`;
check("a stranger cannot transfer it", st(await cat.call("POST", url, { handle: cat.handle })) === 403);
check("an unknown name is refused", st(await ann.call("POST", url, { handle: "nobody-here-1" })) === 404 && st(await ann.call("POST", url, { handle: "a b" })) === 400);
check("not to yourself", st(await ann.call("POST", url, { handle: ann.handle })) === 400);
check("other sites cannot transfer", st(await ann.call("POST", url, { handle: ben.handle }, { origin: "https://evil.example" })) === 403);
check("nobody accepts what was not offered", st(await cat.call("PUT", url)) === 404);

const menu = async item => { await ann.page.goto(BASE + "/dashboard"); await ann.page.waitForLoadState("networkidle"); await ann.page.getByRole("button", { name: new RegExp(`One ${run}`) }).click(); await ann.page.getByRole("menuitem", { name: item }).click(); };
const offer = async to => { await menu("Transfer"); await ann.page.getByLabel("Their Epixo handle").fill("@" + to); await ann.page.getByRole("dialog").getByRole("button", { name: "Transfer" }).click(); await ann.page.getByText(`Waiting for @${to}`).waitFor(); };
await offer(ben.handle);
if (process.env.SHOTS) await ann.page.screenshot({ path: `${process.env.SHOTS}/waiting.png` });
check("the offer is counted", (await ben.call("GET", "/api/me")).data.offers === 1);
check("an offer alone gives no access", st(await ben.call("GET", `/api/projects/${one.id}`)) === 404 && !(await list(ben)).some(p => p.id === one.id));
check("someone else cannot take it", st(await cat.call("PUT", url)) === 404 && st(await cat.call("DELETE", url)) === 200 && (await ben.call("GET", "/api/me")).data.offers === 1);
await menu("Cancel transfer");
await ann.page.getByText(`Waiting for @${ben.handle}`).waitFor({ state: "detached" });
check("the owner can take it back", (await ben.call("GET", "/api/me")).data.offers === 0 && st(await ben.call("PUT", url)) === 404);

await offer(ben.handle);
await ben.page.goto(BASE + "/dashboard");
await ben.page.getByText(`From @${ann.handle}`).waitFor();
if (process.env.SHOTS) await ben.page.screenshot({ path: `${process.env.SHOTS}/offer.png` });
await ben.page.waitForLoadState("networkidle");
await ben.page.getByRole("button", { name: "Decline" }).click();
await ben.page.getByText(`From @${ann.handle}`).waitFor({ state: "detached" });
check("declining leaves it with its owner", (await list(ann)).some(p => p.id === one.id && p.mine && !p.to));

const team = (await ann.call("POST", "/api/teams", { name: `Lab ${run}` })).data.id;
await ann.call("PATCH", `/api/projects/${one.id}`, { team });
await ann.call("PATCH", `/api/projects/${one.id}`, { folder: "Mine" });
await ann.call("POST", `/api/projects/${one.id}/versions`, { name: "Early idea" });
const key = (await ann.call("POST", `/api/projects/${one.id}/link`)).data.link;
await ann.call("POST", url, { handle: ben.handle });
await ben.page.goto(BASE + "/dashboard");
await ben.page.waitForLoadState("networkidle");
await ben.page.getByRole("button", { name: "Accept" }).click();
await ben.page.getByRole("button", { name: new RegExp(`One ${run}`) }).waitFor();
const got = (await list(ben)).find(p => p.id === one.id);
check("accepting makes it theirs, outside any team", got?.mine === 1 && !got.team_id && !got.to, got);
check("its folder, link and earlier versions do not come along", got.folder === "" && got.link === null && !(await ben.call("GET", `/api/projects/${one.id}/versions`)).data.versions.length && st(await cat.call("GET", `/api/links/${key}`)) === 404, got);
check("it leaves the old owner completely", !(await list(ann)).some(p => p.id === one.id) && st(await ann.call("GET", `/api/projects/${one.id}`)) === 404 && st(await ann.call("DELETE", `/api/projects/${one.id}`)) !== 200);
check("nothing about the transfer is kept", !JSON.stringify([(await ben.call("GET", "/api/me/export")).data, (await ben.call("GET", `/api/projects/${one.id}/rev`)).data]).includes(ann.handle) && (await ben.call("GET", "/api/me")).data.unread === 0);
check("it cannot be accepted twice", st(await ben.call("PUT", url)) === 404);
check("deleting the account it was offered to leaves it with its owner", st(await ann.call("POST", `/api/projects/${two.id}/transfer`, { handle: cat.handle })) === 200 && st(await cat.call("DELETE", "/api/me", { confirm: cat.handle })) === 200 && (await list(ann)).some(p => p.id === two.id && !p.to));

for (const p of [ann, ben]) await p.call("DELETE", "/api/me", { confirm: p.handle });
await browser.close();
fs.rmSync(dir, { recursive: true, force: true });
console.log(failed ? `\n${failed} transfer checks failed` : "\nAll transfer checks passed");
process.exit(failed ? 1 : 0);
