// Checks the owner's dashboard: who gets in, what each role may do on the server, and that every screen works.
// Usage: node tests/e2e/admin.mjs   (needs the local build, its test sign-in and DATA_KEY in apps/web/.dev.vars)
import { createRequire } from "node:module";
import { codeAt } from "../../apps/web/src/lib/two-factor.ts";

const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE || "http://localhost:8787", shots = process.env.E2E_SHOTS;
const headers = { origin: BASE }, failures = [];
const expect = (ok, message) => { if (!ok) throw new Error(message); };
async function step(name, fn) {
  try { await fn(); console.log(`ok   ${name}`); }
  catch (e) { failures.push(name); console.log(`FAIL ${name}\n     ${String(e.message).split("\n")[0]}`); }
}

const browser = await chromium.launch();
async function person(as) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }), page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", e => page.errors.push(e.message));
  const r = await page.goto(`${BASE}/api/auth/dev?as=${as}&next=/`);
  expect(r?.ok(), `test sign-in answered ${r?.status()}`);
  const call = async (method, path, data, more = {}) => { const a = await ctx.request.fetch(BASE + path, { method, headers: { ...headers, ...more }, data, maxRedirects: 0 }); return { status: a.status(), text: await a.text(), get j() { try { return JSON.parse(this.text); } catch { return {}; } } }; };
  const me = (await call("GET", "/api/me")).j.user;
  return { ctx, page, call, me };
}
// A code works once, so each use takes the next one the server will still accept.
const used = {};
async function code(secret) {
  let step = Math.max(Math.floor(Date.now() / 30000) - 1, (used[secret] ?? 0) + 1);
  while (step > Math.floor(Date.now() / 30000) + 1) await new Promise(r => setTimeout(r, 1000));
  used[secret] = step;
  return codeAt(secret, step);
}
async function protect(p) {
  const start = await p.call("POST", "/api/admin/two-factor", { step: "start" });
  expect(start.status === 200, `starting two-factor answered ${start.status}: ${start.text.slice(0, 80)}`);
  const done = await p.call("POST", "/api/admin/two-factor", { step: "confirm", code: await code(start.j.secret) });
  expect(done.status === 200 && done.j.codes.length === 10, `confirming answered ${done.status}: ${done.text.slice(0, 80)}`);
  return { secret: start.j.secret, codes: done.j.codes };
}

const boss = await person("boss"), client = await person("client"), helper = await person("editor"), maker = await person("maker");
const person1 = `/api/admin/people/${client.me.id}`, asAdmin = `/api/admin/admins/${helper.me.id}`;
const EVERY = [
  ["GET", "/api/admin/audit"], ["GET", "/api/admin/backups/x"], ["GET", "/api/admin/projects/x"], ["POST", "/api/admin/two-factor", { step: "start" }], ["DELETE", "/api/admin/two-factor"],
  ["PATCH", `/api/admin/people/${client.me.id}`, { verified: true }], ["DELETE", `/api/admin/people/${boss.me.id}`, { confirm: boss.me.handle }], ["PUT", `/api/admin/admins/${client.me.id}`, { title: "Owner", permissions: ["people"] }], ["PATCH", asAdmin], ["DELETE", asAdmin],
  ["POST", "/api/admin/badges", { name: "Mine", icon: "star", color: "blue" }], ["PATCH", "/api/admin/badges/x", {}], ["DELETE", "/api/admin/badges/x"], ["PATCH", "/api/admin/projects/x", { featured: true }], ["DELETE", "/api/admin/projects/x"], ["DELETE", "/api/admin/comments/x"],
  ["POST", "/api/admin/announcements", { body: "Hello" }], ["PATCH", "/api/admin/announcements/x", { live: true }], ["DELETE", "/api/admin/announcements/x"], ["PATCH", "/api/admin/settings", { sign_in: "open" }], ["POST", "/api/admin/backups"], ["DELETE", "/api/admin/backups/x"], ["DELETE", "/api/admin/sessions/x"],
];
const PAGES = ["", "/people", "/projects", "/badges", "/announcements", "/admins", "/settings", "/security", "/audit", "/backups", "/verify"].map(p => "/admin" + p);

await step("someone without a role cannot see that the dashboard exists", async () => {
  for (const p of PAGES) expect((await client.call("GET", p)).status === 404, `${p} opened`);
  for (const [m, p, d] of EVERY) { const r = await client.call(m, p, d); expect(r.status === 404, `${m} ${p} answered ${r.status}`); }
  for (const body of [{ role: "owner" }, { role: "admin", permissions: "people" }, { github_id: "158418132" }, { suspended_at: null, verified: 1 }]) await client.call("PATCH", "/api/me", { name: client.me.name, ...body });
  expect((await client.call("GET", "/api/me")).j.staff === false, "someone gave themselves a role");
});

let key;
await step("the owner gets nothing without two-factor, then sets it up", async () => {
  for (const [m, p, d] of EVERY.filter(e => !e[1].endsWith("two-factor"))) { const r = await boss.call(m, p, d); expect(r.status === 401 && r.j.code === "two-factor", `${m} ${p} answered ${r.status}`); }
  const page = await boss.call("GET", "/admin/people");
  expect(page.status === 307 || /admin\/verify/.test(page.text), `the page answered ${page.status}`);
  expect(!page.text.includes(client.me.handle), "the page held people's names");
  key = await protect(boss);
  expect((await boss.call("POST", "/api/admin/two-factor", { step: "start" })).status === 409, "two-factor could be replaced while it was on");
});

await step("a code works once, and a recovery code works once", async () => {
  const c = await code(key.secret);
  expect((await boss.call("POST", "/api/admin/two-factor", { step: "check", code: c })).status === 200, "a fresh code was refused");
  expect((await boss.call("POST", "/api/admin/two-factor", { step: "check", code: c })).status === 400, "a used code worked again");
  expect((await boss.call("POST", "/api/admin/two-factor", { step: "check", code: key.codes[0].toUpperCase() })).status === 200, "a recovery code was refused");
  expect((await boss.call("POST", "/api/admin/two-factor", { step: "check", code: key.codes[0] })).status === 400, "a recovery code worked twice");
});

await step("another website cannot use the owner's sign-in", async () => {
  for (const o of ["https://evil.example", "null"]) { const r = await boss.call("PATCH", "/api/admin/settings", { read_only: true }, { origin: o }); expect(r.status === 403, `a request from ${o} answered ${r.status}`); }
});

await step("a new browser of the owner needs its own code", async () => {
  const other = await person("boss");
  expect((await other.call("GET", "/api/admin/audit")).status === 401, "a second browser skipped two-factor");
  await other.page.goto(BASE + "/admin", { waitUntil: "networkidle" });
  expect(other.page.url().endsWith("/admin/verify"), "the code screen did not open");
  await other.page.fill("#code", await code(key.secret));
  await other.page.waitForURL(BASE + "/admin");
  await other.page.waitForSelector("h1:has-text('Overview')");
  expect(!other.page.errors.length, other.page.errors.join("; "));
  await other.ctx.close();
});

let badge;
await step("badges: create, give, show on the profile, edit and remove", async () => {
  expect((await boss.call("POST", "/api/admin/badges", { name: "x", icon: "star", color: "red;}" })).status === 400, "a bad badge was accepted");
  expect((await boss.call("POST", "/api/admin/badges", { name: "Beta <b>tester</b>", icon: "rocket", color: "violet", note: "Tried it first" })).status === 200, "the badge was not created");
  await boss.page.goto(BASE + "/admin/badges", { waitUntil: "networkidle" });
  await boss.page.click("button:has-text('Beta <b>tester')");
  await boss.page.fill("[role=dialog] input >> nth=0", "Beta tester");
  await boss.page.click("[role=dialog] button:has-text('Save')");
  await boss.page.waitForSelector("[role=dialog]", { state: "detached" });
  await boss.page.goto(`${BASE}/admin/people?q=${client.me.handle}`, { waitUntil: "networkidle" });
  await boss.page.click(`button:has-text("@${client.me.handle}")`);
  await boss.page.click("[role=switch][aria-label='Beta tester']");
  await boss.page.waitForSelector("[role=switch][aria-label='Beta tester'][aria-checked=true]");
  await boss.page.click("[role=switch][aria-label='Verified maker']");
  await boss.page.waitForSelector("[role=switch][aria-label='Verified maker'][aria-checked=true]");
  const seen = await maker.call("GET", `/u/${client.me.handle}`);
  expect(seen.text.includes("Beta tester") && seen.text.includes("Verified maker"), "the profile does not show them");
  badge = true;
});

await step("roles: an admin can do their part and is refused everything else", async () => {
  expect((await boss.call("PUT", `/api/admin/admins/${boss.me.id}`, { title: "Admin", permissions: ["people"] })).status === 403, "the owner was given a role");
  expect((await boss.call("PUT", asAdmin, { title: "Boss", permissions: ["owner"] })).status === 400, "ownership could be handed out");
  expect((await boss.call("PUT", asAdmin, { title: "Moderator", permissions: ["projects"] })).status === 200, "the admin was not added");
  expect((await helper.call("GET", "/api/admin/projects/x")).status === 401, "the new admin skipped two-factor");
  helper.key = await protect(helper);
  for (const [m, p, d] of EVERY.filter(e => !/projects|comments|two-factor/.test(e[1]))) { const r = await helper.call(m, p, d); expect([403, 404].includes(r.status), `${m} ${p} answered ${r.status} to a moderator`); }
  expect((await helper.call("GET", "/api/admin/projects/x")).status === 200, "a moderator cannot open a project");
  for (const p of ["/people", "/badges", "/announcements", "/admins", "/settings", "/audit", "/backups"]) expect((await helper.call("GET", "/admin" + p)).status === 404, `a moderator opened ${p}`);
  await boss.call("PUT", asAdmin, { title: "Support", permissions: ["people"] });
  expect((await helper.call("PATCH", person1, { headline: "Checked by support" })).status === 200, "support cannot edit a profile");
  expect((await helper.call("PATCH", person1, { verified: false })).status === 403, "support changed a verified tick");
  expect((await helper.call("PATCH", `/api/admin/people/${boss.me.id}`, { name: "Not the owner" })).status === 403, "support changed the owner");
  expect((await helper.call("PATCH", `/api/admin/people/${helper.me.id}`, { headline: "Boss" })).status === 403, "support changed their own account");
  expect((await helper.call("DELETE", person1, { confirm: client.me.handle })).status === 404, "support deleted an account");
  expect((await helper.call("GET", "/api/admin/projects/x")).status === 404, "a permission taken away still worked");
});

await step("suspending signs someone out at once and hides them", async () => {
  expect((await helper.call("PATCH", person1, { suspended: true, note: "Test" })).status === 200, "it was refused");
  expect((await client.call("GET", "/api/me")).j.user === null, "they are still signed in");
  expect((await maker.call("GET", `/u/${client.me.handle}`)).status === 404, "their profile is still public");
  await client.page.goto(`${BASE}/api/auth/dev?as=client&next=/`);
  expect((await client.call("GET", "/api/me")).j.user === null, "they signed in again");
  expect((await helper.call("PATCH", person1, { suspended: false })).status === 200, "it could not be undone");
  await client.page.goto(`${BASE}/api/auth/dev?as=client&next=/`);
  expect((await client.call("GET", "/api/me")).j.user?.id === client.me.id, "they cannot sign in after it was undone");
});

await step("settings: features switch off for others on the server, not for the owner", async () => {
  const set = async d => { const r = await boss.call("PATCH", "/api/admin/settings", d); expect(r.status === 200, `settings answered ${r.status}: ${r.text}`); await new Promise(r => setTimeout(r, 11_000)); };
  await set({ teams: false, approve: true });
  expect((await maker.call("POST", "/api/teams", { name: "Paused team" })).status === 503, "a paused feature still worked");
  const project = (await import("../../apps/editor/core.js")).default.defaultProject(), png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  const rev = (await maker.ctx.request.get(`${BASE}/api/projects/e2eapproval`)).headers()["x-rev"] ?? "0";
  const saved = await maker.call("PUT", "/api/projects/e2eapproval", JSON.stringify({ ...project, pid: "e2eapproval" }), { "content-type": "application/json", "x-rev": rev });
  expect(saved.status === 200, `saving answered ${saved.status}: ${saved.text}`);
  const publish = async () => (await maker.ctx.request.post(`${BASE}/api/projects/e2eapproval/publish`, { headers, multipart: { title: "Waits for approval", description: "", tags: "", images: { name: "a.png", mimeType: "image/png", buffer: png } } })).json();
  const post = await publish();
  expect(post.waiting === true, `it did not wait: ${JSON.stringify(post)}`);
  expect((await client.call("GET", post.url)).status === 404, "others can already see it");
  expect((await boss.call("PATCH", `/api/admin/projects/${post.id}`, { shown: true })).status === 200, "it could not be approved");
  expect((await client.call("GET", post.url)).status === 200, "it is still hidden after approval");
  expect((await publish()).waiting === true && (await client.call("GET", post.url)).status === 404, "a changed project skipped approval");
  expect((await boss.call("DELETE", `/api/admin/projects/${post.id}`)).status === 200, "it could not be removed");
  await set({ teams: true, read_only: true });
  expect((await maker.call("PATCH", "/api/me", { name: maker.me.name })).status === 503, "changes still worked while paused");
  expect((await boss.call("PATCH", "/api/me", { name: boss.me.name })).status === 200, "the owner was locked out");
  await set({ read_only: false, approve: false });
  expect((await maker.call("PATCH", "/api/me", { name: maker.me.name })).status === 200, "changes did not come back");
});

await step("announcements appear for everyone and can be closed", async () => {
  expect((await boss.call("POST", "/api/admin/announcements", { body: "Bad link", link: "javascript:alert(1)" })).status === 400, "a script link was accepted");
  expect((await boss.call("POST", "/api/admin/announcements", { body: "Dashboard test message", link: "/templates", days: 1 })).status === 200, "it was not posted");
  const ctx = await browser.newContext(), page = await ctx.newPage();
  await page.goto(BASE + "/pricing");
  await page.waitForSelector("text=Dashboard test message");
  await page.click("[aria-label='Close message']");
  await page.reload({ waitUntil: "networkidle" });
  expect(!(await page.isVisible("text=Dashboard test message")), "it came back after being closed");
  await ctx.close();
});

await step("backups: made, encrypted, downloaded and complete", async () => {
  const made = await boss.call("POST", "/api/admin/backups");
  expect(made.status === 200, `answered ${made.status}: ${made.text}`);
  const id = /api\/admin\/backups\/([a-z0-9]{12})|"id":"([a-z0-9]{12})","at"/.exec((await boss.call("GET", "/admin/backups")).text.replaceAll("\\", "")), name = id?.[1] ?? id?.[2];
  expect(name, "the page does not list it");
  const sql = (await boss.call("GET", `/api/admin/backups/${name}`)).text;
  expect(sql.includes(`"users"`) && sql.includes(client.me.id) && sql.includes(`"audit"`), "data is missing");
  expect(!/two_factor|"sessions"|token_hash/.test(sql) && !sql.includes(key.secret), "it holds sign-ins or keys");
  expect((await maker.call("GET", `/api/media/backups/${name}/0`)).status === 404, "it can be fetched from the public address");
  if (process.env.BACKUP_FILE) (await import("node:fs")).writeFileSync(process.env.BACKUP_FILE, sql);
  expect((await boss.call("DELETE", `/api/admin/backups/${name}`)).status === 200, "it could not be deleted");
});

await step("every change is in the audit log, and refused tries are in security", async () => {
  const log = (await boss.call("GET", "/api/admin/audit")).text;
  for (const a of ["Created a badge", "Edited a badge", "Changed badges", "Appointed an admin", "Changed an admin's role", "Edited an account", "Suspended an account", "Restored an account", "Changed settings", "Posted an announcement", "Made a backup", "Deleted a backup"]) expect(log.includes(a), `"${a}" is missing`);
  expect(log.includes(`@${helper.me.handle}`), "it does not say which admin did what");
  await boss.page.goto(BASE + "/admin/security", { waitUntil: "networkidle" });
  expect(await boss.page.isVisible("text=Tried to open the dashboard without access"), "the refused try is not shown");
  expect(await boss.page.isVisible("text=Wrong two-factor code"), "the wrong code is not shown");
});

await step("every screen opens, fits a phone and has no errors", async () => {
  boss.page.errors.length = 0;
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    await boss.page.setViewportSize({ width: w, height: h });
    for (const p of PAGES.slice(0, -1)) {
      const r = await boss.page.goto(BASE + p, { waitUntil: "networkidle" });
      expect(r.ok(), `${p} answered ${r.status()}`);
      const wide = await boss.page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wide <= 0, `${p} scrolls sideways by ${wide}px at ${w}`);
      if (shots) await boss.page.screenshot({ path: `${shots}/admin${p.replace("/admin", "").replace("/", "-")}-${w}.png`, fullPage: true });
    }
  }
  expect(!boss.page.errors.length, boss.page.errors.join("; "));
});

await step("pages still match when time passes, or the visitor is in another time zone", async () => {
  const ctx = await browser.newContext({ timezoneId: "Asia/Kolkata", storageState: await boss.ctx.storageState() }), page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(`${new URL(page.url()).pathname}: ${e.message}`));
  await page.clock.setFixedTime(Date.now() + 400 * 86400_000);
  for (const p of ["/admin/people", "/admin/admins", "/admin/projects", "/admin/security", "/dashboard"]) await page.goto(BASE + p, { waitUntil: "networkidle" });
  expect(!errors.length, errors.join("; "));
  await ctx.close();
});

await step("removing an admin ends their access at once", async () => {
  expect((await boss.call("DELETE", asAdmin)).status === 200, "it was refused");
  expect((await helper.call("GET", "/api/admin/projects/x")).status === 404, "they still have access");
});

// Leaves the local database ready for another run.
for (const [, id] of (await boss.call("GET", "/admin/announcements")).text.replaceAll("\\", "").matchAll(/"id":"([a-z0-9]{10})","body":"Dashboard test message"/g)) await boss.call("DELETE", `/api/admin/announcements/${id}`);
if (badge) {
  for (const [, id] of (await boss.call("GET", "/admin/badges")).text.replaceAll("\\", "").matchAll(/"id":"([a-z0-9]{10})","name":"Beta tester"/g)) await boss.call("DELETE", `/api/admin/badges/${id}`);
  await boss.call("PATCH", person1, { verified: false, headline: "" });
}
if (key) await boss.call("DELETE", "/api/admin/two-factor");
await browser.close();
console.log(failures.length ? `${failures.length} dashboard check(s) failed` : "All dashboard checks passed");
process.exit(failures.length ? 1 : 0);
