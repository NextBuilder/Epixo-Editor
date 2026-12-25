// Versions, folders, private links, groups and guides, checked against a running site with test sign-in.
// Usage: BASE=http://localhost:8787 node tests/e2e/history.mjs
import { createRequire } from "node:module";

const require = createRequire(import.meta.url), E = require("../../apps/editor/core.js"), { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8787", run = Date.now().toString(36), browser = await chromium.launch();
let failed = 0;
const check = (name, ok, got) => { if (!ok) failed++; console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${JSON.stringify(got)}`}`); };

async function person(as) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage();
  await ctx.addInitScript(() => localStorage.setItem("epixo.welcomed", "1")); page.setDefaultTimeout(15000);
  page.on("pageerror", e => check(`no page errors for ${as || "a visitor"}`, false, e.message));
  if (as) await page.goto(`${BASE}/api/auth/dev?as=${as}&next=/privacy`);
  const call = async (method, path, data, headers = {}) => { const r = await ctx.request.fetch(BASE + path, { method, headers: { origin: BASE, "content-type": "application/json", ...headers }, data: data === undefined ? undefined : JSON.stringify(data) }), text = await r.text(); let body = text; try { body = JSON.parse(text); } catch {} return { status: r.status(), data: body }; };
  return { ctx, page, call };
}
const board = E.BOARDS.find(b => b.id === "waveshare-esp32-s3-touch-lcd-4-3");
const project = (id, text) => { const p = E.blank(board); p.pid = id; p.name = `History ${run}`; const s = E.mkScreen(p, "Home"); for (let i = 0; i < 3; i++) s.widgets.push(E.mkW(p, "button", { text: i ? "B" + i : text, x: 40 + i * 200, y: 60, w: 140, h: 60 })); p.cur = s.id; return p; };
const [ann, cat, visitor] = await Promise.all([person("owner"), person("guest"), person("")]), id = "h" + run + "aaaa", at = `/api/projects/${id}`;
const text = async () => (await ann.call("GET", at)).data.screens[0].widgets[0].text;

check("saved", (await ann.call("PUT", at, project(id, "one"))).data.rev === 1);
check("a change keeps what was there", (await ann.call("PUT", at, project(id, "two"), { "x-rev": "1" })).data.rev === 2);
await ann.call("PUT", at, project(id, "three"), { "x-rev": "2" });
let list = (await ann.call("GET", at + "/versions")).data.versions;
check("quick saves share one version", list.length === 1, list);
check("it holds the earlier work", (await ann.call("GET", `${at}/versions/${list[0].id}`)).data.screens[0].widgets[0].text === "one");
check("a clash changes nothing and keeps nothing", (await ann.call("PUT", at, project(id, "late"), { "x-rev": "1", "x-keep": "1" })).status === 409 && (await ann.call("GET", at + "/versions")).data.versions.length === 1);
check("a version can be named", (await ann.call("POST", at + "/versions", { name: "  First   draft " })).status === 200 && (await ann.call("GET", at + "/versions")).data.versions.some(v => v.name === "First draft"));
check("a name is needed", (await ann.call("POST", at + "/versions", { name: "" })).status === 400);
for (const [m, p, d] of [["GET", "/versions"], ["POST", "/versions", { name: "x" }], ["GET", `/versions/${list[0].id}`], ["DELETE", `/versions/${list[0].id}`], ["POST", "/link"], ["PATCH", "", { folder: "x" }]]) { const r = await cat.call(m, at + p, d); check(`other people are refused: ${m} ${p || "folder"}`, [403, 404].includes(r.status), r); }
check("signed-out visitors are refused", (await visitor.call("GET", at + "/versions")).status === 401);

check("moved to a folder", (await ann.call("PATCH", at, { folder: "Clients" })).data.folder === "Clients" && (await ann.call("GET", "/api/projects")).data.projects.find(p => p.id === id).folder === "Clients");
const link = (await ann.call("POST", at + "/link")).data.link, page = await visitor.ctx.request.get(`${BASE}/s/${link}`);
check("a private link opens without an account", page.status() === 200 && /noindex/.test(await page.text()));
check("the link answers with the project", (await visitor.call("GET", `/api/links/${link}`)).data.name === `History ${run}`);
await visitor.page.goto(`${BASE}/s/${link}`); await visitor.page.locator("canvas[role=img]").waitFor(); await visitor.page.waitForTimeout(1500);
check("the screens are drawn", await visitor.page.evaluate(() => { const c = document.querySelector("canvas[role=img]"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; return new Set(Array.from({ length: 4000 }, (_, i) => d[(i * 997 * 4) % d.length])).size > 2; }));
const second = (await ann.call("POST", at + "/link")).data.link;
check("a new link replaces the old one", second !== link && (await visitor.call("GET", `/api/links/${link}`)).status === 404 && (await visitor.call("GET", `/api/links/${second}`)).status === 200);
await visitor.page.goto(`${BASE}/editor?link=${second}`); await visitor.page.waitForFunction(n => window.EpixoApp && window.EpixoApp.project().name.startsWith(n), `History ${run}`);
check("a visitor opens their own copy", (await visitor.page.evaluate(() => window.EpixoApp.project().pid)) !== id);
await ann.call("DELETE", at + "/link"); check("the link can be turned off", (await visitor.call("GET", `/api/links/${second}`)).status === 404 && (await visitor.ctx.request.get(`${BASE}/s/${second}`)).status() === 404);

const p = ann.page; await p.goto(BASE + "/dashboard"); const card = p.getByLabel(`More for History ${run}`);
await p.getByRole("button", { name: "Clients" }).first().click(); await card.click(); await p.getByRole("menuitem", { name: "Private link" }).click(); await p.getByRole("button", { name: "Create link" }).click(); await p.getByRole("textbox", { name: "Private link" }).waitFor();
check("the dashboard makes a link", /\/s\/[a-z0-9]{24}$/.test(await p.getByRole("textbox", { name: "Private link" }).inputValue())); await p.keyboard.press("Escape");
await card.click(); await p.getByRole("menuitem", { name: "Move to folder" }).click(); await p.getByLabel("New folder").fill(`Box ${run}`); await p.getByRole("button", { name: "Move", exact: true }).click(); await p.getByRole("button", { name: `Box ${run}` }).waitFor(); check("the dashboard makes folders", true);
const find = p.getByLabel("Search your projects"); await find.fill(`history ${run}`); check("search finds it", await card.count() === 1); await find.fill("zzz no such"); check("search says when nothing fits", await p.getByText("Nothing found").count() === 1);

await p.goto(`${BASE}/editor?open=${id}`); await p.waitForFunction(i => window.EpixoApp && window.EpixoApp.project().pid === i && window.EpixoApp.engineOn(), id); await p.waitForTimeout(500);
await p.keyboard.press("Control+a"); await p.keyboard.press("Control+g"); await p.keyboard.press("Escape");
const spot = i => p.evaluate(i => { const w = window.EpixoApp.project().screens[0].widgets[i], r = document.querySelector("#frame [data-id='" + w.id + "']").getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i), xs = () => p.evaluate(() => window.EpixoApp.project().screens[0].widgets.map(w => w.x)), was = await xs();
const [x, y] = await spot(1); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 40, y + 30, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(150); const now = await xs();
check("a group moves as one", now.every((v, i) => v !== was[i] && v - was[i] === now[0] - was[0]), [was, now]);
await p.mouse.dblclick(...(await spot(2))); await p.waitForTimeout(150); await p.keyboard.press("ArrowRight"); const alone = await xs(); check("a double click reaches one of them", alone[2] === now[2] + 1 && alone[0] === now[0], [now, alone]);
await p.keyboard.press("Control+a"); await p.keyboard.press("Control+Shift+G"); check("ungrouped", await p.evaluate(() => window.EpixoApp.project().screens[0].widgets.every(w => !w.bunch)));
await p.keyboard.press("Escape"); const f = await p.locator("#frame").boundingBox(); await p.mouse.click(f.x + f.width * 0.5, f.y + f.height * 0.8, { button: "right" }); await p.getByText("Upright guide here").click(); await p.waitForTimeout(100);
check("a guide is placed", await p.evaluate(() => window.EpixoApp.project().screens[0].guides.v.length === 1)); const g = await p.locator(".gline.v").boundingBox(); await p.mouse.move(g.x + g.width / 2, f.y + f.height * 0.7); await p.mouse.down(); await p.mouse.move(f.x - 60, f.y + f.height * 0.7, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(100); check("and dragged away", await p.evaluate(() => !window.EpixoApp.project().screens[0].guides));

await p.keyboard.press("Control+k"); await p.keyboard.type("Versions"); await p.keyboard.press("Enter"); await p.locator(".vlist [data-v]").first().waitFor(); list = (await ann.call("GET", at + "/versions")).data.versions;
await p.locator(".vlist [data-v]").filter({ hasNotText: "First draft" }).click(); await p.locator(".vshow img").waitFor(); if (process.env.E2E_SHOTS) await p.screenshot({ path: process.env.E2E_SHOTS + "/versions.png" }); await p.locator("#vGo:not(:disabled)").click(); await p.waitForFunction(() => window.EpixoApp.project().screens[0].widgets[0].text === "one"); await p.waitForFunction(() => !window.EpixoApp.sync().dirty);
check("restored and saved", (await text()) === "one"); const after = (await ann.call("GET", at + "/versions")).data.versions; check("what it replaced is kept", after.length === list.length + 1, [list.length, after.length]);
await p.keyboard.press("Control+z"); check("undo brings it back", await p.evaluate(() => window.EpixoApp.project().screens[0].widgets[0].text === "three"));
await p.waitForFunction(() => !window.EpixoApp.sync().dirty); await ann.call("DELETE", at); check("deleting a project deletes its versions", (await ann.call("GET", at + "/versions")).status === 404);
await browser.close(); console.log(failed ? `\n${failed} failed` : "\nall passed"); process.exit(failed ? 1 : 0);
