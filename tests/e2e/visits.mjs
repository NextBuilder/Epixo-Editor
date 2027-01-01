// What a visit costs and shows: one request that runs code for someone who is not signed in, the same page for everybody with
// their own likes on it, and lists that go on where they stopped. Run like the other tests here, against the local build.
import { BASE, browser, expect, finish, person, sql, step } from "./kit.mjs";

const run = Date.now().toString(36), guest = await person(), maker = await person("maker"), fan = await person("client");
sql("DELETE FROM rate");
// Thirty projects with titles nobody else uses.
const t = Math.floor(Date.now() / 1000), rows = Array.from({ length: 30 }, (_, i) => `('v${run}${String(i).padStart(2, "0")}', '${maker.me.id}', 'Visit${run} ${i}', 'visit${run}', 'Round 1.28', 'Brand${run}', 240, 240, '{}', ${i}, ${t - i * 60}, ${t})`);
sql(`INSERT INTO posts (id, owner_id, title, tags, board_label, brand, w, h, json, likes, created_at, updated_at) VALUES ${rows.join(", ")}`);
const id = `v${run}05`, at = `/community/${id}`;

// Files are answered without running our code. Pages and everything under /api are not. Pictures people uploaded are left out:
// a browser keeps them for good after the first time.
async function cost(p, path) {
  const seen = [], note = r => { const u = new URL(r.url()); if (u.origin === BASE && (r.resourceType() === "document" || (u.pathname.startsWith("/api/") && !u.pathname.startsWith("/api/media/")) || u.searchParams.has("_rsc"))) seen.push(u.pathname); };
  p.page.on("request", note);
  await p.page.goto(BASE + path, { waitUntil: "networkidle" });
  p.page.off("request", note);
  return seen;
}

await step("a visit without signing in asks our code once", async () => {
  for (const path of ["/", "/community", at, "/makers", `/u/${maker.me.handle}`, "/templates", "/boards", "/library", "/docs", "/pricing", "/login"]) {
    const seen = await cost(guest, path);
    expect(seen.length === 1, `${path} asked ${seen.length} times: ${seen.join(" ")}`);
  }
  expect(await guest.page.isVisible("text=Sign in"), "there is no way to sign in");
});

await step("a browser that signed in before the update still knows who it is", async () => {
  await fan.ctx.clearCookies({ name: "epx_in" });
  await fan.page.goto(BASE + "/community", { waitUntil: "networkidle" });
  expect(await fan.page.isVisible("[aria-label='Your account']"), "the account menu is missing");
  expect((await fan.ctx.cookies()).some(c => c.name === "epx_in" && !c.httpOnly), "the cookie did not come back");
});

await step("that cookie opens nothing by itself", async () => {
  const fake = await person();
  await fake.ctx.addCookies([{ name: "epx_in", value: "1", url: BASE }]);
  for (const [m, path] of [["GET", "/api/projects"], ["POST", `/api/posts/${id}/like`], ["PATCH", "/api/me"], ["GET", "/api/notifications"]]) { const r = await fake.call(m, path); expect(r.status === 401 || r.status === 405, `${m} ${path} answered ${r.status}`); }
  expect((await fake.call("GET", `/api/posts/${id}/me`)).j.user === null, "it is taken for a person");
  await fake.page.goto(BASE + at, { waitUntil: "networkidle" });
  expect(await fake.page.isVisible("text=Sign in"), "the page treats it as signed in");
  await fake.ctx.close();
});

await step("everyone gets the same project page, with their own likes, saves and comments on it", async () => {
  await fan.page.goto(BASE + at, { waitUntil: "networkidle" });
  expect((await fan.page.getAttribute("button[aria-label^='Like']", "aria-pressed")) === "false", "it starts out liked");
  await fan.page.click("button[aria-label^='Like']"); await fan.page.click("button:has-text('Save')");
  await fan.page.fill('section[aria-labelledby="comments-h"] textarea', `Lovely ${run}`);
  await Promise.all([fan.page.waitForResponse(r => r.url().endsWith("/comments") && r.request().method() === "POST"), fan.page.press('section[aria-labelledby="comments-h"] textarea', "Enter")]);
  await fan.page.reload({ waitUntil: "networkidle" });
  expect((await fan.page.getAttribute("button[aria-label^='Like']", "aria-pressed")) === "true" && await fan.page.isVisible("button:has-text('Saved')"), "the like or save is not shown");
  expect(await fan.page.isVisible(`text=Lovely ${run}`), "their own comment is missing");
  const html = await (await fetch(BASE + at, { headers: { accept: "text/html" } })).text();
  const named = html.split(fan.me.handle).length - 1; expect(named === 0 || html.includes(`Lovely ${run}`), "the shared page names the last person who looked");
  expect(!html.includes("epx_") && !/"liked"|"saved"/.test(html), "the shared page holds something personal");
  expect(await fan.page.isVisible("button:has-text('Follow')") && await fan.page.isVisible("button:has-text('Report')"), "follow or report is missing");
  await maker.page.goto(BASE + at, { waitUntil: "networkidle" });
  expect(await maker.page.isVisible("text=Unpublish") && !(await maker.page.isVisible("button:has-text('Follow')")) && !(await maker.page.isVisible("button:has-text('Report')")), "the maker does not see their own tools");
});

await step("a maker sees a change at once, and a hidden project only they can open", async () => {
  sql(`UPDATE posts SET title = 'Renamed ${run}', updated_at = updated_at + 5 WHERE id = '${id}'`);
  await maker.page.goto(BASE + at, { waitUntil: "networkidle" });
  await maker.page.waitForSelector(`h1:has-text("Renamed ${run}")`, { timeout: 5000 });
  const other = `/community/v${run}06`;
  sql(`UPDATE posts SET hidden = 1 WHERE id = 'v${run}06'`);
  expect((await guest.page.goto(BASE + other)).status() === 404, "a visitor can open it");
  expect((await fan.page.goto(BASE + other)).status() === 404, "someone else can open it");
  expect((await maker.page.goto(BASE + other)).status() === 200 && await maker.page.isVisible("text=Hidden from the community"), "its maker cannot open it");
  for (const p of [guest, fan]) expect((await p.call("GET", `/api/posts/v${run}06/me`)).text.includes("Lovely") === false && !(await p.call("GET", `/api/posts/v${run}06/me`)).j.mine, "it says something about a hidden project");
});

await step("the list goes on where it stopped, and is still there after going back", async () => {
  const page = guest.page, cards = () => page.$$eval("article h3 a", l => l.map(a => a.textContent));
  await page.goto(`${BASE}/community?q=visit${run}&sort=new`, { waitUntil: "networkidle" });
  expect((await cards()).length === 24, `the first part has ${(await cards()).length}`);
  await page.click("text=Show more");
  await page.waitForFunction(() => document.querySelectorAll("article h3 a").length > 24);
  const all = await cards();
  // One was renamed and one hidden in the steps before, but the tag still finds the renamed one.
  expect(all.length === 29 && new Set(all).size === 29, `${all.length} after the second part`);
  expect(!(await page.isVisible("text=Show more")), "it offers more than there is");
  await page.locator("article h3 a").nth(27).click();
  await page.waitForURL(/\/community\/v/);
  await page.goBack();
  await page.waitForSelector("article h3 a");
  expect((await cards()).length === 29, `${(await cards()).length} after going back`);
  const bare = await (await fetch(`${BASE}/community?q=visit${run}&sort=new`, { headers: { accept: "text/html" } })).text(), link = bare.match(/href="(\/community\?[^"]*after=[^"]*)"/)?.[1].replaceAll("&amp;", "&");
  expect(link && (await (await fetch(BASE + link, { headers: { accept: "text/html" } })).text()).match(/<h3/g)?.length === 5, "the link does not work without scripts");
});

await step("a search needs two letters, finds parts of words and says so when nothing fits", async () => {
  const page = guest.page, open = q => page.goto(`${BASE}/community?q=${encodeURIComponent(q)}`, { waitUntil: "networkidle" });
  await open("a"); expect(await page.isVisible("text=at least 2 letters"), "one letter is searched for");
  await open(`isit${run}`); expect((await page.$$("article")).length === 24, "part of a word finds nothing");
  await open(`no such thing ${run}`); expect(await page.isVisible("text=No matches"), "it does not say that nothing fits");
  await page.goto(`${BASE}/makers?q=a`); expect(await page.isVisible("text=at least 2 letters"), "one letter is searched for on Makers");
  for (const q of ['"', "'\"--", "a OR b", "title:x", "*", "%%", "\u0000ab", "NEAR(a b)"]) for (const path of ["/community?q=", "/makers?q=", "/api/posts?q=", "/makers?skill="]) { const r = await fetch(BASE + path + encodeURIComponent(q), { headers: { accept: "text/html" } }); expect(r.status === 200, `${path}${q} answered ${r.status}`); }
  for (const path of ["/community?q=a&q=b", "/community?after=x", "/community?after=1~2~3~4", "/api/posts?after=%27"]) expect((await fetch(BASE + path, { headers: { accept: "text/html" } })).status === 200, `${path} fails`);
});

await step("views are counted without the maker's own", async () => {
  const other = `v${run}09`, views = () => sql(`SELECT views FROM posts WHERE id = '${other}'`)[0].views;
  for (let i = 0; i < 7; i++) await fetch(`${BASE}/community/${other}`, { headers: { accept: "text/html" } });
  for (const p of [fan, maker]) await p.page.goto(`${BASE}/community/${other}`, { waitUntil: "networkidle" });
  // They wait for twenty seconds in the site's memory, and then for the hourly job.
  await new Promise(r => setTimeout(r, 22000));
  const job = await fetch(`${BASE}/cdn-cgi/handler/scheduled`);
  expect(job.ok, `the hourly job answered ${job.status}`);
  expect(views() === 8, `${views()} instead of 8`);
  await fetch(`${BASE}/cdn-cgi/handler/scheduled`);
  expect(views() === 8, `the next hourly job counted them again: ${views()}`);
});

// The most each page may download on a phone's first visit, in KB, and how much may jump about. Raise a number only on purpose.
const BUDGET = { "/": 600, "/community": 800, [at]: 500, "/makers": 550, "/templates": 1450, "/boards": 950, "/library": 600, "/docs": 400, "/editor/": 1100 };
await step("pages stay small, and nothing jumps while they load", async () => {
  const said = [], wrong = [];
  for (const [path, most] of Object.entries(BUDGET)) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), blobs = new Set();
    let bytes = 0;
    // As on Android, which has no font of ours: Geist downloads and takes the place of the phone's own font.
    await page.route(/\.css(\?|$)/, async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/-apple-system, ?BlinkMacSystemFont, ?("SF Pro \w+", ?)?/g, "") }); });
    // It comes late, as on a slow connection, so a text that moves then is seen.
    await page.route(/\.woff2/, async r => { await new Promise(f => setTimeout(f, 900)); await r.continue(); });
    await cdp.send("Network.enable");
    cdp.on("Network.requestWillBeSent", e => { if (!e.request.url.startsWith(BASE)) blobs.add(e.requestId); });
    cdp.on("Network.loadingFinished", e => { if (!blobs.has(e.requestId)) bytes += e.encodedDataLength; });
    await page.addInitScript(() => { window.moved = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { window.moved += e.value; })).observe({ type: "layout-shift", buffered: true }); });
    await page.goto(BASE + path, { waitUntil: "load" });
    await page.waitForTimeout(3000);
    const kb = Math.round(bytes / 1024), moved = await page.evaluate(() => window.moved);
    said.push(`${path} ${kb} KB, ${moved.toFixed(3)}`);
    if (kb > most) wrong.push(`${path} downloads ${kb} KB, and ${most} is the most it may`);
    if (moved >= 0.1) wrong.push(`${path} moves by ${moved.toFixed(2)} while it loads`);
    await ctx.close();
  }
  console.log("     " + said.join("; "));
  expect(!wrong.length, wrong.join("; "));
});

await step("signing out clears the cookie, and the next visit asks once again", async () => {
  await fan.page.goto(BASE + "/", { waitUntil: "networkidle" });
  await fan.page.click("[aria-label='Your account']"); await Promise.all([fan.page.waitForEvent("framenavigated"), fan.page.click("text=Sign out")]); await fan.page.waitForLoadState("networkidle");
  expect(!(await fan.ctx.cookies()).some(c => /epx/.test(c.name)), "a cookie stayed");
  expect((await cost(fan, "/")).length === 1, "it still asks who is there");
  expect([...guest.page.errors, ...maker.page.errors, ...fan.page.errors].length === 0, `script errors: ${[...guest.page.errors, ...maker.page.errors, ...fan.page.errors].join("; ")}`);
});

sql(`DELETE FROM posts WHERE id LIKE 'v${run}%'`);
await finish("visit");
