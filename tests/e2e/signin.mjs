// Checks signing in and linking a second way to sign in, with made-up GitHub, Google and Apple servers.
// Usage: node tests/e2e/signin.mjs   (needs the local build with settings from tests/e2e/vars.mjs)
import { createHash } from "node:crypto";
import http from "node:http";
import { BASE, browser, check, expect, finish, person, protect, sql, step } from "./kit.mjs";

const OWNER = "158418132", OWNER_GOOGLE = "100000000000000000001", run = String(Date.now()).slice(-9);
// Who the made-up providers say is signed in with them.
const who = { github: {}, google: {}, apple: {} }, codes = new Map();
const PLACE = { "/github.com/login/oauth/authorize": "github", "/accounts.google.com/o/oauth2/v2/auth": "google", "/appleid.apple.com/auth/authorize": "apple" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x"), q = url.searchParams, say = x => res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(x));
  let body = "";
  for await (const c of req) body += c;
  const provider = PLACE[url.pathname];
  if (provider) {
    const code = `c${codes.size}`, back = q.get("redirect_uri"), answer = new URLSearchParams({ code, state: q.get("state") });
    codes.set(code, { ...who[provider], challenge: q.get("code_challenge"), nonce: q.get("nonce"), client: q.get("client_id") });
    if (provider !== "apple") return res.writeHead(302, { location: `${back}?${answer}` }).end();
    return res.writeHead(200, { "content-type": "text/html" }).end(`<form method="post" action="${back}">${[...answer].map(([k, v]) => `<input name="${k}" value="${v}">`).join("")}</form><script>document.forms[0].submit()</script>`);
  }
  if (/token$/.test(url.pathname)) {
    const given = body.startsWith("{") ? JSON.parse(body) : Object.fromEntries(new URLSearchParams(body)), found = codes.get(given.code);
    if (!found || (found.challenge && createHash("sha256").update(given.code_verifier ?? "").digest("base64url") !== found.challenge)) return res.writeHead(400).end("{}");
    if (!url.pathname.includes("apple")) return say({ access_token: given.code });
    const claims = { iss: "https://appleid.apple.com", aud: found.client, exp: Math.floor(Date.now() / 1000) + 300, nonce: found.nonce, sub: found.id };
    return say({ id_token: `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y` });
  }
  const me = codes.get((req.headers.authorization ?? "").slice(7));
  if (!me) return res.writeHead(401).end("{}");
  say(url.pathname.includes("github") ? { id: Number(me.id), login: me.login, name: me.name } : { sub: me.id, name: me.name });
}).listen(8799);
await new Promise(r => server.once("listening", r));

// Signs in through a provider and says where the browser ends up.
async function enter(p, provider, id, name = "Asha Rao", login = `asha${run}`) {
  who[provider] = { id, name, login };
  await p.page.goto(`${BASE}/api/auth/${provider}?next=/settings`, { waitUntil: "load" });
  await p.page.waitForURL(u => u.origin === BASE && !u.pathname.startsWith("/api/"));
  p.me = (await p.call("GET", "/api/me")).j.user;
  return new URL(p.page.url());
}
async function link(p, provider, id) {
  who[provider] = { id, name: "Asha Rao", login: `asha${run}` };
  await p.page.goto(BASE + "/settings", { waitUntil: "networkidle" });
  await p.page.click(`[aria-label='Link ${{ github: "GitHub", google: "Google", apple: "Apple" }[provider]}']`);
  await p.page.waitForURL(u => u.origin === BASE && u.searchParams.has("link"));
  return new URL(p.page.url()).searchParams.get("link");
}
const has = (id, column) => sql(`SELECT ${column} AS v FROM users WHERE id = '${id}'`)[0]?.v;

const asha = await person(), twin = await person();
await step("a new person signs in with GitHub, and the same name elsewhere is somebody else", async () => {
  expect((await enter(asha, "github", `7${run}`)).pathname === "/settings" && asha.me, "GitHub did not sign them in");
  await enter(twin, "google", `8${run}`);
  expect(twin.me && twin.me.id !== asha.me.id, "two people with one name share an account");
});

await step("Google can be linked in Settings, and then opens the same account", async () => {
  expect((await link(asha, "google", `9${run}`)) === "done", "it was not linked");
  await asha.page.waitForSelector("[aria-label='Unlink Google']");
  const other = await person();
  await enter(other, "google", `9${run}`, "A different name");
  expect(other.me?.id === asha.me.id, "it opened another account");
  expect((await asha.call("GET", "/api/me")).j.user.name === "Asha Rao", "the name was changed");
  await other.ctx.close();
});

await step("Apple can be linked too, though its answer comes from another site", async () => {
  expect((await link(asha, "apple", `a${run}`)) === "done", "it was not linked");
  const other = await person();
  await enter(other, "apple", `a${run}`);
  expect(other.me?.id === asha.me.id, "it opened another account");
  await other.ctx.close();
});

await step("an account that belongs to someone else is refused, and nothing is joined", async () => {
  expect((await link(twin, "github", `7${run}`)) === "taken", "it was linked");
  expect((await link(twin, "github", OWNER)) === "taken", "the owner's GitHub account was linked");
  await twin.call("DELETE", "/api/me/sign-in/google");
  expect(has(twin.me.id, "github_id") === null && has(twin.me.id, "google_id") === `8${run}`, "their account changed");
});

await step("nobody can remove their last way to sign in", async () => {
  expect((await twin.call("DELETE", "/api/me/sign-in/google")).status === 409, "the only one was removed");
  await asha.page.goto(BASE + "/settings", { waitUntil: "networkidle" });
  await asha.page.click("[aria-label='Unlink Google']");
  await asha.page.click("[aria-label='Confirm: unlink Google']");
  await asha.page.waitForSelector("[aria-label='Link Google']");
  const both = await Promise.all(["github", "apple"].map(p => asha.call("DELETE", `/api/me/sign-in/${p}`)));
  expect(both.map(r => r.status).sort().join() === "200,409", `two at once answered ${both.map(r => r.status)}`);
});

await step("linking must be finished by the browser and session that started it", async () => {
  who.google = { id: `5${run}`, name: "Mallory" };
  const url = (await asha.call("POST", "/api/me/sign-in/google")).j.url, answer = await fetch(url, { redirect: "manual" }).then(r => r.headers.get("location").replace(BASE, ""));
  expect(/error=failed/.test((await twin.call("GET", answer)).headers.location), "another browser finished it");
  // Even with the starting browser's cookie, another person's session is refused.
  const saved = (await asha.ctx.cookies()).find(c => c.name === "epx_oauth");
  await twin.ctx.addCookies([saved]);
  expect(/link=failed/.test((await twin.call("GET", answer)).headers.location), "another person's session finished it");
  expect((await fetch(BASE + "/api/me/sign-in/google", { method: "POST", headers: { origin: "https://evil.example" } })).status === 403, "another site could start it");
  expect(!sql(`SELECT id FROM users WHERE google_id = '5${run}'`).length, "it was linked");
});

await step("a session older than ten minutes cannot change how to sign in", async () => {
  who.google = { id: `5${run}`, name: "Mallory" };
  const url = (await asha.call("POST", "/api/me/sign-in/google")).j.url;
  sql(`UPDATE sessions SET created_at = created_at - 700 WHERE user_id = '${asha.me.id}'`);
  const late = await fetch(url, { redirect: "manual" }).then(r => r.headers.get("location").replace(BASE, ""));
  expect(/link=again/.test((await asha.call("GET", late)).headers.location), "a link started in time was finished too late");
  for (const m of ["POST", "DELETE"]) { const r = await asha.call(m, "/api/me/sign-in/apple"); expect(r.status === 401 && r.j.code === "sign-in", `${m} answered ${r.status}`); }
  await asha.page.goto(BASE + "/settings", { waitUntil: "networkidle" });
  await asha.page.click("[aria-label='Link Google']");
  await asha.page.waitForSelector("button:has-text('Sign in again')");
});

const boss = await person("boss"), stranger = `6${run}`;
let key;
await step("the owner needs a two-factor code to link, and only the Google account named in the settings is accepted", async () => {
  sql(`UPDATE users SET google_id = NULL WHERE github_id = '${OWNER}'; DELETE FROM two_factor`);
  who.google = { id: OWNER_GOOGLE, name: "Olive" };
  expect(/error=link/.test(await enter(await person(), "google", OWNER_GOOGLE)), "the owner's Google account opened something before it was linked");
  const early = await boss.call("POST", "/api/me/sign-in/google");
  expect(early.status === 409, `without two-factor it answered ${early.status}`);
  key = await protect(boss);
  sql("UPDATE sessions SET checked_at = checked_at - 700");
  const old = await boss.call("POST", "/api/me/sign-in/google");
  expect(old.status === 401 && old.j.code === "two-factor", `without a fresh code it answered ${old.status}`);
  expect((await check(boss, key)) === 200, "a fresh code was refused");
  expect((await link(boss, "google", stranger)) === "number", "another Google account was not refused");
  expect((await boss.page.textContent("#sign-in")).includes(stranger), "the owner is not shown its number");
  expect(!boss.page.url().includes(stranger), "the number is in the address");
  expect(has(boss.me.id, "google_id") === null, "it was linked");
  await twin.ctx.addCookies([{ name: "epx_number", value: stranger, url: BASE + "/settings" }]);
  expect(!(await twin.call("GET", "/settings?link=number")).text.includes(stranger), "someone else is shown a number");
  expect((await link(boss, "google", OWNER_GOOGLE)) === "done", "the owner's own Google account was not linked");
  for (const p of ["github", "apple"]) expect((await boss.call(p === "apple" ? "POST" : "DELETE", `/api/me/sign-in/${p}`)).status === (p === "apple" ? 404 : 403), `${p} could be changed`);
});

await step("the owner's Google account opens the dashboard, after a code", async () => {
  const p = await person();
  await enter(p, "google", OWNER_GOOGLE);
  expect(p.me?.id === boss.me.id, "it did not open the owner's account");
  expect((await p.call("GET", "/api/me")).j.extra?.[0] === "/admin", "the menu does not offer the dashboard");
  expect((await p.call("GET", "/api/admin/audit")).status === 401, "it opened without a code");
  expect((await check(p, key)) === 200 && (await p.call("GET", "/api/admin/audit")).status === 200, "it stayed closed after a code");
  await p.ctx.close();
});

await step("a different Google account gets nothing, even when the database says it is linked", async () => {
  const p = await person();
  await enter(p, "google", stranger);
  expect(p.me?.id !== boss.me.id && !(await p.call("GET", "/api/me")).j.extra, "a stranger's Google account got in");
  sql(`DELETE FROM users WHERE google_id = '${stranger}'; UPDATE users SET google_id = '${stranger}' WHERE id = '${boss.me.id}'`);
  const q = await person();
  expect(/error=closed/.test(await enter(q, "google", stranger)) && !q.me, "changing the database opened the owner's account");
  sql(`UPDATE users SET google_id = '${OWNER_GOOGLE}' WHERE id = '${boss.me.id}'`);
  await boss.page.goto(BASE + "/admin/security", { waitUntil: "networkidle" });
  expect(await boss.page.isVisible("text=Someone tried to sign in to your account another way"), "the owner is not told");
});

await step("the owner is told about every new sign-in, and can sign the other browsers out", async () => {
  sql(`DELETE FROM notifications WHERE kind = 'sign-in'`);
  const other = await browser.newContext({ userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/149.0 Safari/537.36", extraHTTPHeaders: { "cf-ipcountry": "NO" } });
  await other.request.get(`${BASE}/api/auth/dev?as=boss&next=/robots.txt`);
  const signedIn = async () => !!(await (await other.request.get(BASE + "/api/me")).json()).user;
  expect(await signedIn(), "the other browser is not signed in");
  await boss.page.goto(BASE + "/notifications", { waitUntil: "networkidle" });
  const note = await boss.page.textContent("li:has-text('New sign-in to your account')");
  expect(/Chrome on Windows, \w/.test(note) && new RegExp(`${new Date().getUTCFullYear()}.*UTC`).test(note), `it says: ${note}`);
  await boss.page.click("button:has-text('Sign out every other browser')");
  await boss.page.waitForSelector("text=Every other browser is signed out");
  expect(!(await signedIn()), "the other browser is still signed in");
  expect((await boss.call("GET", "/api/admin/audit")).status === 200, "this browser was signed out too");
  expect(!(await twin.call("GET", "/notifications")).text.includes("New sign-in to your account"), "someone else was told");
  expect((await fetch(BASE + "/api/auth/logout?others=1", { method: "POST", headers: { origin: "https://evil.example" } })).status === 403, "another site could sign browsers out");
});

await step("setting up two-factor signs out every other browser", async () => {
  expect((await boss.call("DELETE", "/api/admin/two-factor")).status === 200, "it could not be turned off");
  const setup = await person("boss"), left = await person("boss");
  await protect(setup);
  expect(!(await left.call("GET", "/api/me")).j.user && !(await boss.call("GET", "/api/me")).j.user, "another browser is still signed in");
  expect((await setup.call("DELETE", "/api/admin/two-factor")).status === 200, "this browser was signed out too");
});

await step("no page showed an error", async () => { for (const p of [asha, twin, boss]) expect(!p.page.errors.length, p.page.errors.join("; ")); });

// Leaves the local database ready for another run.
sql(`UPDATE users SET google_id = NULL WHERE github_id = '${OWNER}'; DELETE FROM users WHERE id IN ('${asha.me?.id}', '${twin.me?.id}'); DELETE FROM two_factor; DELETE FROM rate`);
server.close();
await finish("sign-in");
