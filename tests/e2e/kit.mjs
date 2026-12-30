// What the account and dashboard tests share. They need the local build, with settings from tests/e2e/vars.mjs.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { codeAt } from "../../apps/web/src/lib/two-factor.ts";

export const BASE = process.env.BASE || "http://localhost:8787";
export const WEB = fileURLToPath(new URL("../../apps/web/", import.meta.url));
export const browser = await createRequire(import.meta.url)("playwright").chromium.launch();
export const expect = (ok, message) => { if (!ok) throw new Error(message); };

const failures = [];
export async function step(name, fn) {
  try { await fn(); console.log(`ok   ${name}`); }
  catch (e) { failures.push(name); console.log(`FAIL ${name}\n     ${String(e.message).split("\n")[0]}`); }
}
export async function finish(what) {
  await browser.close();
  console.log(failures.length ? `${failures.length} ${what} check(s) failed` : `All ${what} checks passed`);
  process.exit(failures.length ? 1 : 0);
}

// A browser, signed in as one of the made-up people, or as nobody.
export async function person(as) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }), page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", e => page.errors.push(e.message));
  if (as) {
    const r = await page.goto(`${BASE}/api/auth/dev?as=${as}&next=/`);
    expect(r?.ok(), `test sign-in answered ${r?.status()}`);
  }
  const call = async (method, path, data, more = {}) => {
    const a = await ctx.request.fetch(BASE + path, { method, headers: { origin: BASE, ...more }, data, maxRedirects: 0 });
    return { status: a.status(), headers: a.headers(), text: await a.text(), get j() { try { return JSON.parse(this.text); } catch { return {}; } } };
  };
  return { ctx, page, call, me: (await call("GET", "/api/me")).j.user };
}

// A code works once, so each use takes the next one the server will still accept.
const used = {};
export async function code(secret) {
  let step = Math.max(Math.floor(Date.now() / 30000) - 1, (used[secret] ?? 0) + 1);
  while (step > Math.floor(Date.now() / 30000) + 1) await new Promise(r => setTimeout(r, 1000));
  used[secret] = step;
  return codeAt(secret, step);
}
export async function protect(p) {
  const start = await p.call("POST", "/api/admin/two-factor", { step: "start" });
  expect(start.status === 200, `starting two-factor answered ${start.status}: ${start.text.slice(0, 80)}`);
  const done = await p.call("POST", "/api/admin/two-factor", { step: "confirm", code: await code(start.j.secret) });
  expect(done.status === 200 && done.j.codes.length === 10, `confirming answered ${done.status}: ${done.text.slice(0, 80)}`);
  return { secret: start.j.secret, codes: done.j.codes };
}
// Passes two-factor again in another browser of the owner.
export const check = async (p, key) => (await p.call("POST", "/api/admin/two-factor", { step: "check", code: await code(key.secret) })).status;

// Changes the local database directly, the way someone who got into it would.
export function sql(text) {
  const out = execFileSync("npx", ["wrangler", "d1", "execute", "DB", "--local", "--json", "--command", text], { cwd: WEB, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, WRANGLER_SEND_METRICS: "false" } });
  return JSON.parse(out.slice(out.indexOf("["))).at(-1).results;
}
