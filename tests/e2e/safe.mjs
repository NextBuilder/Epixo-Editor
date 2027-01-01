// Nothing is lost and nothing is hidden when an account is full, the database breaks, the engine does not load or a picture
// is a trap. Checked against a running site with test sign-in.
// Usage: BASE=http://localhost:8787 node tests/e2e/safe.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
import { deflateSync } from "node:zlib";
import { BASE, WEB, browser, expect, finish, person, sql, step } from "./kit.mjs";

const E = createRequire(import.meta.url)("../../apps/editor/core.js"), run = Date.now().toString(36);
sql("DELETE FROM rate");
const board = E.BOARDS.find(b => b.id === "waveshare-esp32-s3-touch-lcd-4-3"), MB = 1024 * 1024, LIMIT = 100 * MB;
const [who, other, visitor] = [await person("guest"), await person("client"), await person("")];
for (const p of [who, other, visitor]) { await p.ctx.addInitScript(() => { try { localStorage.setItem("epixo.welcomed", "1"); } catch {} }); p.page.setDefaultTimeout(15000); }
const project = (id, name, size = 0) => { const p = E.blank(board); p.pid = id; p.name = name; const s = E.mkScreen(p, "Home"); s.widgets.push(E.mkW(p, "label", { text: name, x: 40, y: 40, w: 300, h: 60 })); p.cur = s.id; if (size) s.widgets[0].note = "x".repeat(size); return p; };
const save = (p, id, name, size, rev = 0) => p.call("PUT", `/api/projects/${id}`, JSON.stringify(project(id, name, size)), { "content-type": "application/json", "x-rev": String(rev) });
const used = id => sql(`SELECT used FROM users WHERE id = '${id}'`)[0].used, setUsed = (id, n) => sql(`UPDATE users SET used = ${Math.round(n)} WHERE id = '${id}'`);
const open = async (page, id) => { await page.goto(`${BASE}/editor?open=${id}`); await page.waitForFunction(i => window.EpixoApp?.project().pid === i, id); await page.waitForTimeout(300); };
const rename = async (page, name) => { await page.fill("#pname", name); await page.press("#pname", "Enter"); };
const stateIs = (page, text) => page.waitForFunction(t => document.querySelector("#saveState").title.includes(t), text);
const chunk = (name, data) => { const b = Buffer.alloc(12 + data.length), body = Buffer.concat([Buffer.from(name), data]); b.writeUInt32BE(data.length); body.copy(b, 4); let c = ~0; for (const x of body) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } b.writeUInt32BE(~c >>> 0, 8 + data.length); return b; };
const png = (w, h) => { const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([1, 0, 0, 0, 0], 8); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.alloc((Math.ceil(w / 8) + 1) * h), { level: 9 })), chunk("IEND", Buffer.alloc(0))]); };
const id = `safe${run}a`, real = used(who.me.id);

await step("saves sent together stop at the limit, and what was saved is still there", async () => {
  expect((await save(who, id, "First")).j.rev === 1, "the first save failed");
  setUsed(who.me.id, LIMIT - 5.5 * MB);
  const all = await Promise.all(Array.from({ length: 16 }, (_, i) => save(who, `${id}${i}`, `Big ${i}`, MB)));
  const good = all.filter(r => r.status === 200).length, full = all.filter(r => r.status === 507);
  expect(good === 5 && full.length === 11, `${good} were kept and ${full.length} refused: ${all.map(r => r.status)}`);
  expect(full.every(r => /Delete projects/.test(r.j.error)), "the refusal does not say what to do");
  expect(used(who.me.id) <= LIMIT, `it holds ${used(who.me.id)}`);
  expect((await save(who, id, "Grown", MB, 1)).status === 507, "a project could still grow");
  expect((await who.call("GET", `/api/projects/${id}`)).j.name === "First", "the last good version is gone");
});

await step("the other ways in are closed too", async () => {
  const part = await who.call("POST", "/api/parts", { name: "Part", team: null, part: E.packPart ? E.packPart(project("x", "Part"), project("x", "Part").screens[0].widgets) : { widgets: project("x", "P").screens[0].widgets, w: 300, h: 60, pad: "x".repeat(MB) } });
  expect([507, 400].includes(part.status), `a library part answered ${part.status}`);
  setUsed(who.me.id, LIMIT);
  expect((await who.call("POST", `/api/projects/${id}/versions`, { name: "Named" })).status === 507, "a version was kept");
  const fd = { title: "Too much", description: "", tags: "", images: { name: "a.png", mimeType: "image/png", buffer: png(64, 64) } };
  const post = await who.ctx.request.post(`${BASE}/api/projects/${id}/publish`, { headers: { origin: BASE }, multipart: fd });
  expect(post.status() === 507 && sql("SELECT COUNT(*) AS n FROM leftovers")[0].n === 0, `publishing answered ${post.status()}`);
  const link = await who.call("POST", "/api/connections", { label: "Test", client: "claude" }), token = /epx_[\w-]+/.exec(link.text)?.[0];
  expect(token, `no AI connection: ${link.text}`);
  const ai = await visitor.call("POST", `/api/mcp/${token}`, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "new_project", arguments: { name: "By AI" } } }, { origin: "" });
  expect(/no storage left/.test(ai.text), `an AI app got ${ai.text.slice(0, 200)}`);
  expect(!(await who.call("GET", "/api/projects")).text.includes("By AI"), "the AI app's project was kept");
  await save(other, `${id}gift`, "Gift", 1000);
  const offer = await other.call("POST", `/api/projects/${id}gift/transfer`, { handle: who.me.handle });
  expect(offer.status === 200, `offering answered ${offer.status}: ${offer.text}`);
  const got = await who.call("PUT", `/api/projects/${id}gift/transfer`);
  expect(got.status === 507, `accepting answered ${got.status}: ${got.text}`);
  expect((await other.call("GET", `/api/projects/${id}gift`)).status === 200, "the giver lost it");
  await other.call("DELETE", `/api/projects/${id}gift`);
});

await step("the editor keeps work in the browser while the account is full, and saves it once there is room", async () => {
  const { page } = who;
  await open(page, id);
  await rename(page, "Kept here");
  await page.getByRole("alertdialog", { name: "No room in your account" }).waitFor();
  const text = await page.getByRole("alertdialog").innerText();
  expect(/safe in this browser/.test(text) && /Delete projects/.test(text), text);
  await page.keyboard.press("Escape");
  await stateIs(page, "Your account is full");
  await page.reload(); await page.waitForFunction(() => window.EpixoApp?.project().name === "Kept here");
  // Opening another project does not replace it.
  await open(page, `${id}0`);
  await page.evaluate(i => window.EpixoApp.openSaved(i), id);
  expect(await page.evaluate(() => window.EpixoApp.project().name) === "Kept here", "it was replaced");
  setUsed(who.me.id, MB);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await stateIs(page, "Saved to your account");
  expect((await who.call("GET", `/api/projects/${id}`)).j.name === "Kept here", "the account did not get it");
});

await step("someone else in the same browser does not see waiting work", async () => {
  const { page } = who;
  setUsed(who.me.id, LIMIT);
  await rename(page, `Private ${run}`); await page.getByRole("alertdialog", { name: "No room in your account" }).waitFor();
  await page.goto(`${BASE}/api/auth/dev?as=client&next=/privacy`);
  await page.goto(`${BASE}/editor?new=1`); await page.waitForFunction(() => window.EpixoApp && !location.search);
  await page.click("#saveState"); await page.waitForTimeout(700);
  expect(!(await page.locator("#modalRoot").innerText()).includes(`Private ${run}`), "the list shows it");
  const theirs = await other.call("GET", "/api/projects");
  expect(!theirs.text.includes(`Private ${run}`), "it went to the other account");
  setUsed(who.me.id, MB);
  await page.goto(`${BASE}/api/auth/dev?as=guest&next=/privacy`);
  await page.goto(`${BASE}/editor`);
  for (let i = 0; i < 30 && (await who.call("GET", `/api/projects/${id}`)).j.name !== `Private ${run}`; i++) await page.waitForTimeout(300);
  expect((await who.call("GET", `/api/projects/${id}`)).j.name === `Private ${run}`, "it did not come back to its owner");
});

await step("an edit made offline or just before the tab closes is kept", async () => {
  const { page, ctx } = who;
  await open(page, id);
  await ctx.setOffline(true);
  await rename(page, "Made offline"); await page.waitForTimeout(400);
  await ctx.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await stateIs(page, "Saved to your account");
  expect((await who.call("GET", `/api/projects/${id}`)).j.name === "Made offline", "the offline edit was lost");
  await rename(page, "Tab closed");
  await page.goto("about:blank");
  await page.goto(`${BASE}/editor`); await page.waitForFunction(() => window.EpixoApp?.project().name === "Tab closed");
  await stateIs(page, "Saved to your account");
});

await step("steady work is saved to the account now and then, and leaving the page sends the rest", async () => {
  const p = await person("client"), { page, ctx } = p, mine = `${id}steady`; let puts = 0;
  // Without an AI app, which would be given changes sooner.
  sql(`DELETE FROM ai_connections WHERE user_id = '${other.me.id}'`);
  expect((await save(other, mine, "Steady")).status === 200, "the project was not made");
  await ctx.addInitScript(() => localStorage.setItem("epixo.welcomed", "1")); page.setDefaultTimeout(15000);
  await open(page, mine);
  await rename(page, "Steady"); await stateIs(page, "Saved to your account");
  page.on("request", r => { if (r.method() === "PUT" && r.url().endsWith(`/api/projects/${mine}`)) puts++; });
  for (let i = 0; i < 14; i++) { await rename(page, `Steady ${i}`); await page.waitForTimeout(1700); }
  expect(puts >= 1 && puts <= 4, `24 seconds of work were saved ${puts} times`);
  await rename(page, "The very last word");
  await page.goto("about:blank");
  let name; for (let i = 0; i < 30 && name !== "The very last word"; i++) { await new Promise(r => setTimeout(r, 100)); name = (await other.call("GET", `/api/projects/${mine}`)).j.name; }
  expect(name === "The very last word", `the account has "${name}"`);
  await other.call("DELETE", `/api/projects/${mine}`);
  await ctx.close();
});

await step("a full browser says so", async () => {
  const p = await person(""), { page } = p;
  await page.addInitScript(() => { localStorage.setItem("epixo.welcomed", "1"); const put = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.brimful && String(v).length > 500) throw new DOMException("full", "QuotaExceededError"); return put.call(this, k, v); }; });
  await page.goto(`${BASE}/editor`); await page.waitForFunction(() => window.EpixoApp);
  await page.evaluate(() => { window.brimful = true; });
  await rename(page, "No room"); await page.getByRole("alertdialog", { name: "This browser is full" }).waitFor();
  expect(/Not saved/.test(await page.locator("#saveState").getAttribute("title")), "the save indicator looks fine");
  await p.ctx.close();
});

await step("Settings and the dashboard show how full the account is", async () => {
  setUsed(who.me.id, 85 * MB);
  await who.page.goto(`${BASE}/dashboard`); await who.page.getByText("Your account is almost full").waitFor();
  await who.page.goto(`${BASE}/settings`); expect(/85 MB used\s+100 MB/.test(await who.page.locator("#storage").innerText()), await who.page.locator("#storage").innerText());
  const r = await save(who, id, "Nearly", 10, (await who.call("GET", `/api/projects/${id}/rev`)).j.rev);
  expect(r.j.nearly >= 84 && r.j.nearly <= 85, `a save answered ${r.text}`);
});
setUsed(who.me.id, real);

const html = { accept: "text/html" }, look = async path => { const r = await visitor.call("GET", path, undefined, html); return { ...r, shared: r.headers["x-epixo-cache"] }; };
await step("while the database is broken, visitors keep the last good page and nobody is told that things are gone", async () => {
  const good = await look("/community");
  expect(good.status === 200, `it answered ${good.status} before`);
  await visitor.page.waitForTimeout(500);
  sql("ALTER TABLE posts RENAME COLUMN title TO title_gone");
  try {
    const kept = await look("/community");
    expect(kept.status === 200 && kept.shared === "hit" && !/could not load/.test(kept.text), `the shared page answered ${kept.status} ${kept.shared}`);
    for (const path of [`/community?brand=first${run}`, `/u/${who.me.handle}?x`, "/community/nothing", `/makers?q=first${run}`]) {
      const r = await look(path);
      if (path.startsWith("/makers") && r.status === 200) continue;
      expect(r.status === 500 && /This page could not load/.test(r.text) && /Try again/.test(r.text), `${path} answered ${r.status}`);
      expect(!/Be the first to share|No matches|not here/.test(r.text), `${path} says that there is nothing`);
      expect(/frame-ancestors 'none'/.test(r.headers["content-security-policy"]) && r.headers["cache-control"] === "no-store", `${path} lost its headers`);
    }
    expect((await who.call("GET", "/dashboard?tab=published", undefined, html)).text.length > 0, "the dashboard answered nothing");
    await who.page.goto(`${BASE}/dashboard?tab=published`); await who.page.getByRole("heading", { name: "This page could not load" }).waitFor();
    await who.page.getByRole("button", { name: "Try again" }).waitFor();
    expect(!/Nothing published yet/.test(await who.page.locator("body").innerText()), "it says nothing was published");
  } finally { sql("ALTER TABLE posts RENAME COLUMN title_gone TO title"); }
  const back = await look(`/community?brand=first${run}`);
  expect(back.status === 200 && /No matches/.test(back.text), `afterwards it answered ${back.status}`);
  await who.page.getByRole("button", { name: "Try again" }).click(); await who.page.getByText("Nothing published yet").or(who.page.locator("article").first()).first().waitFor();
});

await step("a page that is really gone is not kept", async () => {
  const p = await person(`gone${run}`.slice(0, 18)), path = `/u/${p.me.handle}`;
  const was = await look(path); expect(was.status === 200, `it answered ${was.status}`);
  expect((await p.call("DELETE", "/api/me", { confirm: p.me.handle })).status === 200, "the account could not be deleted");
  // The shared copy is refreshed a minute later. A new address of the same page shows what the next one gets.
  const now = await p.call("GET", path, undefined, { cookie: "epx_session=nobody" });
  expect(now.status === 404, `it answered ${now.status}`);
  await p.ctx.close();
});

await step("without the engine, editing, saving and exporting still work", async () => {
  const p = await person("guest"), { page, ctx } = p;
  await ctx.addInitScript(() => localStorage.setItem("epixo.welcomed", "1")); page.setDefaultTimeout(15000);
  await ctx.route(/\.wasm/, r => r.abort());
  await open(page, id);
  await page.waitForFunction(() => document.querySelector("#engChip").textContent.includes("Quick preview"));
  await rename(page, "No engine"); await stateIs(page, "Saved to your account");
  expect(await page.locator("#frame .w-label").count() === 1, "the design is not drawn");
  await page.click("#exportBtn");
  const [file] = await Promise.all([page.waitForEvent("download"), page.locator("#modalRoot .primary").last().click()]);
  expect(/\.(zip|json|c)$/.test(file.suggestedFilename()), file.suggestedFilename());
  expect(!page.errors.length, page.errors.join(", "));
  await ctx.close();
});

await step("a panel that breaks leaves the others working, and the fault is counted without saying what was made", async () => {
  sql("DELETE FROM browser_errors");
  const p = await person("guest"), { page, ctx } = p, sent = [];
  await ctx.addInitScript(() => localStorage.setItem("epixo.welcomed", "1")); page.setDefaultTimeout(15000);
  page.on("request", r => { if (r.url().endsWith("/api/errors")) sent.push(r.postData()); });
  await open(page, id); await page.waitForFunction(() => window.EpixoApp.engineOn());
  await page.click('#leftTabs [data-t="layers"]');
  // One widget with a name the layer list cannot read.
  await page.evaluate(() => { const real = String.prototype.replace; window.mend = () => { String.prototype.replace = real; }; Object.defineProperty(window.EpixoApp.project().screens[0], "name", { configurable: true, get() { throw new TypeError("secret words"); }, enumerable: false }); });
  await page.click('#leftTabs [data-t="screens"]');
  await page.locator("#leftBody", { hasText: "This panel stopped working" }).waitFor();
  await page.evaluate(() => { delete window.EpixoApp.project().screens[0].name; window.EpixoApp.project().screens[0].name = "Home"; });
  await page.locator("#leftBody button", { hasText: "Try again" }).click();
  expect(!/stopped working/.test(await page.locator("#leftBody").innerText()), "trying again did nothing");
  await rename(page, "Still works"); await stateIs(page, "Saved to your account");
  for (let i = 0; i < 20 && !sent.length; i++) await page.waitForTimeout(100);
  expect(sent.length >= 1 && sent.every(s => !/secret|Still|guest/i.test(s) && /"page":"editor","kind":"TypeError","at":"app\.js:\d+/.test(s)), `it sent ${sent}`);
  await page.waitForTimeout(400);
  const rows = sql("SELECT * FROM browser_errors"); expect(rows.length >= 1 && rows[0].kind === "TypeError", JSON.stringify(rows));
  await page.evaluate(() => { for (let i = 0; i < 40; i++) { const e = new RangeError("x"); e.stack = `x\n at ${location.origin}/editor/app.js:${i}:1`; window.epixoError(e); } });
  await page.waitForTimeout(600); expect(sent.length <= 5, `one page sent ${sent.length}`);
  for (const bad of [{ page: "u/someone", kind: "TypeError", at: "a.js:1" }, { page: "u", kind: "my project name", at: "a.js:1" }, { page: "u", kind: "TypeError", at: "anything at all" }, { page: "u", kind: "TypeError", at: "a.js:1", note: "x" }])
    expect((await visitor.call("POST", "/api/errors", bad)).status === 400, `${JSON.stringify(bad)} was accepted`);
  expect((await visitor.call("POST", "/api/errors", { page: "u", kind: "TypeError", at: "a.js:1" }, { origin: "https://evil.example" })).status === 403, "another site can report");
  await ctx.close();
});

await step("a version over a day old moves out of the database, and still opens and comes back in the editor", async () => {
  const maker = await person("maker"), at = `/api/projects/${id}old`;
  await maker.ctx.addInitScript(() => { try { localStorage.setItem("epixo.welcomed", "1"); } catch {} });
  const r2 = /"r2_buckets"/.test(fs.readFileSync(WEB + "wrangler.jsonc", "utf8"));
  expect((await save(maker, `${id}old`, "Before")).status === 200, "the first save failed");
  expect((await maker.call("POST", `${at}/versions`, { name: "Kept" })).status === 200, "no version was kept");
  await save(maker, `${id}old`, "After", 0, 1);
  const v = (await maker.call("GET", `${at}/versions`)).j.versions.find(v => v.name === "Kept"), was = (await maker.call("GET", `${at}/versions/${v.id}`)).text, full = used(maker.me.id);
  expect(JSON.parse(was).name === "Before", "the version holds something else");
  sql(`UPDATE versions SET at = at - 90000 WHERE id = '${v.id}'`);
  const job = await fetch(`${BASE}/cdn-cgi/handler/scheduled`);
  expect(job.ok, `the hourly job answered ${job.status}`);
  const row = sql(`SELECT file, length(json) AS left FROM versions WHERE id = '${v.id}'`)[0];
  expect(r2 ? row.file === `versions/${v.id}` && row.left === 0 : row.file === "" && row.left > 0, `it is at "${row.file}" with ${row.left} letters left`);
  expect((await maker.call("GET", `${at}/versions/${v.id}`)).text === was && used(maker.me.id) === full, "it changed on the way");
  expect((await maker.call("GET", `/api/media/versions/${v.id}`)).status === 404 && (await maker.call("GET", "/api/media/backups/x/0")).status === 404, "a private file has a public address");
  await open(maker.page, `${id}old`);
  await maker.page.keyboard.press("Control+k"); await maker.page.keyboard.type("Versions"); await maker.page.keyboard.press("Enter");
  await maker.page.locator(".vlist [data-v]").filter({ hasText: "Kept" }).click();
  await maker.page.locator("#vGo:not(:disabled)").click();
  await maker.page.waitForFunction(() => window.EpixoApp.project().name === "Before");
  await maker.page.waitForFunction(() => !window.EpixoApp.sync().dirty);
  await maker.call("DELETE", at);
  expect(sql(`SELECT COUNT(*) AS n FROM leftovers WHERE key = 'versions/${v.id}'`)[0].n === (r2 ? 1 : 0), "the file of a deleted version is not on the list");
  if (r2) { sql("UPDATE leftovers SET at = 5"); await fetch(`${BASE}/cdn-cgi/handler/scheduled`); expect(sql("SELECT COUNT(*) AS n FROM leftovers")[0].n === 0, "it was not tidied away"); }
});

await step("a small file that unpacks into a huge picture is refused, everywhere pictures come in", async () => {
  const send = (path, name, buffer, more = {}) => who.ctx.request.post(BASE + path, { headers: { origin: BASE }, multipart: { ...more, [name]: { name: "a.png", mimeType: "image/png", buffer } } });
  const bomb = png(20000, 20000), fine = png(64, 64); expect(bomb.length < 100_000, `the sample is ${bomb.length} bytes`);
  for (const [name, b] of [["huge", bomb], ["one line too many", png(8, 4097)], ["cut short", fine.subarray(0, fine.length - 14)], ["text", Buffer.from("<svg onload=alert(1)>".repeat(5))]]) {
    expect((await send("/api/me/avatar", "file", b)).status() === 400, `a photo that is ${name} was accepted`);
    expect((await send(`/api/projects/${id}/publish`, "images", b, { title: "A trap", description: "", tags: "" })).status() === 400, `a screen that is ${name} was accepted: ${(await send(`/api/projects/${id}/publish`, "images", b, { title: "A trap", description: "", tags: "" })).status()}`);
  }
  const ok = await send("/api/me/avatar", "file", png(4096, 4096)); expect(ok.status() === 200, `a good one answered ${ok.status()}`);
  expect((await who.ctx.request.get(BASE + (await ok.json()).avatar)).status() === 200, "the new photo is not shown");
  expect((await who.call("DELETE", "/api/me/avatar")).status === 200 && sql("SELECT COUNT(*) AS n FROM leftovers")[0].n === 0, "files were left behind");
});

for (const p of (await who.call("GET", "/api/projects")).j.projects.filter(p => p.id.startsWith(id))) await who.call("DELETE", `/api/projects/${p.id}`);
await finish("data safety");
