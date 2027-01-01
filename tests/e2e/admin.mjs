// Checks the owner's dashboard: that it works for the owner. Who is kept out is in attack.mjs.
// Usage: node tests/e2e/admin.mjs   (needs the local build with settings from tests/e2e/vars.mjs)
import { BASE, browser, code, expect, finish, person, protect, sql, step } from "./kit.mjs";

const shots = process.env.E2E_SHOTS, headers = { origin: BASE };

sql("DELETE FROM two_factor; DELETE FROM rate");
const boss = await person("boss"), client = await person("client"), maker = await person("maker");
const person1 = `/api/admin/people/${client.me.id}`;
const PAGES = ["", "/people", "/projects", "/badges", "/announcements", "/settings", "/security", "/audit", "/backups", "/verify"].map(p => "/admin" + p);

let key;
await step("the owner gets nothing without two-factor, then sets it up", async () => {
  for (const [m, p] of [["GET", "/api/admin/audit"], ["PATCH", person1], ["PATCH", "/api/admin/settings"], ["POST", "/api/admin/backups"]]) { const r = await boss.call(m, p); expect(r.status === 401 && r.j.code === "two-factor", `${m} ${p} answered ${r.status}`); }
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

await step("people: their profile can be edited, and the owner's own account cannot be touched", async () => {
  expect((await boss.call("PATCH", person1, { headline: "Checked by the owner" })).status === 200, "a profile could not be edited");
  for (const [m, d] of [["PATCH", { suspended: true }], ["DELETE", { confirm: boss.me.handle }]]) expect((await boss.call(m, `/api/admin/people/${boss.me.id}`, d)).status === 403, `${m} changed the owner`);
});

await step("suspending signs someone out at once and hides them", async () => {
  expect((await boss.call("PATCH", person1, { suspended: true, note: "Test" })).status === 200, "it was refused");
  expect((await client.call("GET", "/api/me")).j.user === null, "they are still signed in");
  expect((await maker.call("GET", `/u/${client.me.handle}`)).status === 404, "their profile is still public");
  await client.page.goto(`${BASE}/api/auth/dev?as=client&next=/`);
  expect((await client.call("GET", "/api/me")).j.user === null, "they signed in again");
  expect((await boss.call("PATCH", person1, { suspended: false })).status === 200, "it could not be undone");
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
  // Copies of the page made before the message must not hide it.
  await (await fetch(BASE + "/pricing", { headers: { accept: "text/html" } })).text();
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
  for (const a of ["Created a badge", "Edited a badge", "Changed badges", "Edited an account", "Suspended an account", "Restored an account", "Changed settings", "Posted an announcement", "Made a backup", "Deleted a backup"]) expect(log.includes(a), `"${a}" is missing`);
  await boss.page.goto(BASE + "/admin/security", { waitUntil: "networkidle" });
  await client.call("GET", "/admin"), await client.call("GET", "/api/admin/audit"), await boss.page.reload({ waitUntil: "networkidle" });
  expect(await boss.page.isVisible("text=Tried to open the dashboard without access"), "the refused try is not shown");
  expect(await boss.page.isVisible("text=Wrong two-factor code"), "the wrong code is not shown");
});

await step("today's use of the free plan is shown, with a warning from half of a limit", async () => {
  const day = new Date().toISOString().slice(0, 10), was = sql(`SELECT n FROM totals WHERE day = '${day}'`)[0]?.n;
  const put = n => sql(`INSERT OR REPLACE INTO totals (day, n) VALUES ('${day}', '${JSON.stringify(n)}')`);
  const look = async () => { await boss.page.goto(BASE + "/admin", { waitUntil: "networkidle" }); return [await boss.page.innerText("#today"), (await boss.page.innerText("main")).replace(await boss.page.innerText("#today"), "")]; };
  try {
    put({ hits: 1200, rows_written: 30000 });
    const [calm, top] = await look();
    expect(/Requests\s+1,\d{3} of 100,000\s*1%/.test(calm) && /Database rows written\s+30,\d{3} of 100,000\s*30%/.test(calm), `the panel says: ${calm}`);
    expect(!/free limit/.test(top), "it warns too early");
    put({ hits: 1200, rows_written: 60500 });
    const [, warned] = await look();
    expect(/Database rows written: 60% of today's free limit is used/.test(warned), "there is no warning at 60%");
    await boss.page.click("a[href='#today']");
    await boss.page.waitForFunction(() => { const r = document.querySelector("#today").getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; });
    if (shots) for (const [name, width, scheme] of [["light", 1280, "light"], ["dark", 1280, "dark"], ["phone", 390, "light"]]) { await boss.page.setViewportSize({ width, height: 900 }); await boss.page.emulateMedia({ colorScheme: scheme }); await look(); await boss.page.screenshot({ path: `${shots}/today-${name}.png`, fullPage: true }); }
    await boss.page.setViewportSize({ width: 1280, height: 900 }); await boss.page.emulateMedia({ colorScheme: null });
  } finally { put(was ? JSON.parse(was) : {}); }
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
  for (const p of ["/admin/people", "/admin/projects", "/admin/security", "/dashboard"]) await page.goto(BASE + p, { waitUntil: "networkidle" });
  expect(!errors.length, errors.join("; "));
  await ctx.close();
});

// Leaves the local database ready for another run.
for (const [, id] of (await boss.call("GET", "/admin/announcements")).text.replaceAll("\\", "").matchAll(/"id":"([a-z0-9]{10})","body":"Dashboard test message"/g)) await boss.call("DELETE", `/api/admin/announcements/${id}`);
if (badge) {
  for (const [, id] of (await boss.call("GET", "/admin/badges")).text.replaceAll("\\", "").matchAll(/"id":"([a-z0-9]{10})","name":"Beta tester"/g)) await boss.call("DELETE", `/api/admin/badges/${id}`);
  await boss.call("PATCH", person1, { verified: false, headline: "" });
}
if (key) await boss.call("DELETE", "/api/admin/two-factor");
await finish("dashboard");
