// @ts-ignore Built by `npm run cf:build`.
import app from "./.open-next/worker.js";
import { moveVersions } from "./src/lib/archive";
import { api } from "./src/edge/api";
import { checkBackup, dailyBackup } from "./src/lib/backup";
import { sweep } from "./src/lib/leftovers";
import { rankPosts } from "./src/lib/rank";
import { SORRY } from "./src/lib/sorry";
import { VIEWS, addTotals, addViews } from "./src/lib/totals";
import { counting } from "./src/lib/usage";
import { HINT, METHODS, OWN_CHECK, hasSession, isBadBot, isProbe, isSearch, keyOf, madeUp, maxBody, needsHint, projectOf, sharedPageKey, signInFirst, tallies, withNonce } from "./src/lib/edge";

// Seconds: when a page is refreshed behind the scenes, when a visitor waits for a new one, and how long the last good one is
// kept in case none can be made.
const FRESH = 300, STALE = 600, SPARE = 86400;
const KEEP = 60;
// A project's page is never shown without asking the database for longer than this, so one that was hidden or taken back is gone
// within a minute. While nothing about it changed, the same copy stays for up to an hour.
const PROJECT_STALE = 60, PROJECT_KEEP = 3600;

const refuse = (status: number, text: string, headers: Record<string, string> = {}) =>
  new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });

// Only scripts carrying this answer's own one-time code may run, so code slipped into a page does nothing.
async function render(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
  const own = await api(request, env, ctx);
  if (own) return own;
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const asked = new Request(request);
  // Next.js reads the code from here and puts it on the scripts it writes.
  asked.headers.set("content-security-policy", `script-src 'nonce-${nonce}'`);
  const res: Response = await app.fetch(asked, env, ctx);
  const policy = res.headers.get("content-security-policy");
  if (!policy || !res.headers.get("content-type")?.startsWith("text/html")) return res;
  const page = new Response(res.body, res);
  page.headers.set("content-security-policy", withNonce(policy, nonce));
  // A "not modified" answer would pair a new code with the old page.
  page.headers.delete("etag");
  page.headers.delete("last-modified");
  const notice = await noticeNow(env), made = res.headers.has("x-nextjs-prerender");
  if (!notice && !made) return page;
  const pen = new HTMLRewriter();
  if (notice) pen.on("html", { element: el => void el.setAttribute("data-notice", notice) });
  // Pages made at build time hold nothing from visitors, so their scripts get the code here.
  if (made) pen.on("script", { element: el => void el.setAttribute("nonce", nonce) });
  return pen.transform(page);
}

// The site's announcement travels inside every page, so nobody has to ask for it. Remembered for a minute.
let notice: { at: number; text: string | null } | null = null;
async function noticeNow(env: CloudflareEnv): Promise<string | null> {
  if (notice && Date.now() - notice.at < 60_000) return notice.text;
  try {
    const row = await env.DB.prepare("SELECT id, body, link, link_label FROM announcements WHERE live = 1 AND (ends_at IS NULL OR ends_at > ?) ORDER BY created_at DESC LIMIT 1").bind(Math.floor(Date.now() / 1000)).first();
    notice = { at: Date.now(), text: row ? JSON.stringify(row) : null };
  } catch { notice = { at: Date.now() - 50_000, text: notice?.text ?? null }; }
  return notice.text;
}

// Everything a project's page shows, in one short code. One question to the database tells whether the page is still right.
async function stateOf(id: string, env: CloudflareEnv): Promise<string> {
  const row = await env.DB.prepare(`SELECT p.title, p.description, p.tags, p.images, p.board_label, p.hidden, p.updated_at, p.likes, p.remixes, p.comments, p.featured_at,
    u.suspended_at, u.handle, u.name, u.avatar, u.verified, u.hire_open, o.title AS origin, o.hidden AS origin_hidden
    FROM posts p JOIN users u ON u.id = p.owner_id LEFT JOIN posts o ON o.id = p.remix_of WHERE p.id = ?`).bind(id).first();
  return hex(new TextEncoder().encode(JSON.stringify(row)));
}
const hex = async (data: BufferSource) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", data))].map(x => x.toString(16).padStart(2, "0")).join("");

// Counts a body whose size was not given up front, and refuses it when it passes the limit.
async function renderCapped(request: Request, max: number, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
  if (!request.body || request.headers.has("content-length")) return render(request, env, ctx);
  let size = 0;
  const count = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, out) {
      size += chunk.byteLength;
      if (size > max) out.error(new Error("Body too large"));
      else out.enqueue(chunk);
    },
  });
  try {
    const res = await render(new Request(request, { body: request.body.pipeThrough(count) }), env, ctx);
    return size > max ? refuse(413, "That request is too large.") : res;
  } catch (e) {
    if (size > max) return refuse(413, "That request is too large.");
    throw e;
  }
}

// `at` is when a copy was last known to be right, and `made` when it was made.
type Copy = { body: ArrayBuffer; headers: [string, string][]; at: number; made: number; refreshing?: boolean; wait?: number };
const saidIn = (c: Copy, name: string) => c.headers.find(([k]) => k === name)?.[1];

// The Cache API does nothing on workers.dev addresses, so each running copy of the site also remembers recent pages itself.
const memory = new Map<string, Copy>();

function remember(id: string, copy: Copy) {
  memory.delete(id);
  memory.set(id, copy);
  if (memory.size > KEEP) memory.delete(memory.keys().next().value!);
}

async function recall(id: string, cache: Cache): Promise<Copy | null> {
  const copy = memory.get(id);
  if (copy && Date.now() - copy.at < SPARE * 1000) return copy;
  const stored = await cache.match(id);
  if (!stored) return null;
  const at = Number(stored.headers.get("x-rendered")), found = { body: await stored.arrayBuffer(), headers: [...stored.headers], at, made: at };
  remember(id, found);
  return found;
}

// Pages being made right now, so that a crowd asking for the same one waits for a single answer.
const making = new Map<string, Promise<Copy | number | null>>();

const LIMITED = () => refuse(429, "Too many requests. Try again in a minute.", { "retry-after": "60" });

// Signed-out visitors share one copy of each public page: served at once, and refreshed in the background after five minutes.
// After ten minutes a visitor waits for a new one, and gets the last good copy only when it cannot be made. Pages made at build
// time stay until the site is published again or its announcement changes.
// `allowed` is asked only when a page has to be made, so searching for what others just searched for is free.
async function sharedPage(key: string, env: CloudflareEnv, ctx: ExecutionContext, allowed: () => Promise<boolean>): Promise<Response> {
  const project = projectOf(new URL(key).pathname), stale = project ? PROJECT_STALE : STALE, fresh = Math.min(FRESH, stale / 2);
  const cache = (caches as unknown as { default: Cache }).default;
  const id = `${key}${key.includes("?") ? "&" : "?"}__v=${env.VERSION?.id ?? "dev"}`;
  const build = async (done: (c: Copy | number | null) => void, known?: string) => {
    // Both are read before the page is made: a change in between makes the next visitor's page a new one.
    const said = encodeURIComponent((await noticeNow(env)) ?? ""), state = project ? known ?? (await stateOf(project, env).catch(() => "")) : "";
    // Only the address decides what is stored, so no header a visitor sends can change what others see.
    const res = await render(new Request(key, { headers: { accept: "text/html" } }), env, ctx).catch(e => { console.error("page", e); return new Response(null, { status: 500 }); });
    if (res.status === 404 || res.status === 410) {
      memory.delete(id);
      ctx.waitUntil(cache.delete(id));
    }
    if (res.status !== 200 || res.headers.has("set-cookie")) return done(res.status === 200 ? null : res.status), res;
    const page = new Response(res.body, res), at = Date.now();
    page.headers.set("cache-control", `public, max-age=${SPARE}`);
    page.headers.set("x-rendered", String(at));
    page.headers.set("x-notice", said);
    page.headers.set("x-state", state);
    page.headers.delete("vary");
    const spare = page.clone();
    ctx.waitUntil((async () => {
      const body = await spare.arrayBuffer(), headers = [...spare.headers], copy = { body, headers, at, made: at };
      remember(id, copy);
      done(copy);
      await cache.put(id, new Response(body, { headers }));
    })().finally(() => done(null)));
    return page;
  };
  const make = async (ask = false, known?: string) => {
    let done!: (c: Copy | number | null) => void;
    const mine = new Promise<Copy | number | null>(r => { done = r; });
    making.set(id, mine);
    ctx.waitUntil(mine.finally(() => { if (making.get(id) === mine) making.delete(id); }));
    try {
      if (ask && !(await allowed())) return done(null), LIMITED();
      return await build(done, known);
    } catch (e) { done(null); throw e; }
  };
  // Waits for a page someone else is already making. If that takes too long or comes to nothing, this visitor makes one.
  const makeOnce = async (): Promise<Response> => {
    for (let other; (other = making.get(id)); ) {
      const got = await Promise.race([other, new Promise<"late">(r => setTimeout(r, 5000, "late"))]);
      if (got === "late") break;
      if (got !== null) return typeof got === "number" ? new Response(null, { status: got }) : new Response(got.body, { headers: got.headers });
    }
    return make(true);
  };
  const hit = await recall(id, cache), age = hit ? Date.now() - hit.at : 0;
  const outdated = !!hit && saidIn(hit, "x-notice") !== encodeURIComponent((await noticeNow(env)) ?? "");
  const old = !!hit && age > fresh * 1000 && !saidIn(hit, "x-nextjs-prerender");
  // Makes the page again, unless it is a project's page on which nothing changed.
  const renew = async (hit: Copy): Promise<Response | null> => {
    let state: string | undefined;
    if (project && !outdated) {
      state = await stateOf(project, env).catch(() => undefined);
      if (state && state === saidIn(hit, "x-state") && Date.now() - hit.made < PROJECT_KEEP * 1000) return hit.at = Date.now(), null;
    }
    const r = await make(false, state);
    // After a fault, the next try waits a little, so a broken database is not asked by every visitor.
    if (r.status >= 500) hit.wait = Date.now() + 5000;
    return r;
  };
  let made: Response | null = null;
  if (!hit) made = await makeOnce();
  else if ((outdated || old) && !hit.refreshing && Date.now() > (hit.wait ?? 0)) {
    hit.refreshing = true;
    const next = renew(hit).finally(() => { hit.refreshing = false; });
    if (!outdated && age <= stale * 1000) ctx.waitUntil(next.then(r => r?.body?.cancel()));
    else {
      made = await next;
      if (made && made.status >= 500) made = (await made.body?.cancel(), null);
    }
  }
  const res = made ?? new Response(hit!.body, { headers: hit!.headers });
  const out = new Response(res.body, res);
  out.headers.set("cache-control", "private, no-cache");
  out.headers.set("vary", "Cookie, Accept, RSC");
  out.headers.set("x-epixo-cache", made ? "miss" : "hit");
  for (const h of ["x-rendered", "x-notice", "x-state"]) out.headers.delete(h);
  return out;
}

// A page that failed is answered with one that needs nothing to work. Apps, scripts and pictures keep the answer they got.
async function answer(request: Request, env: CloudflareEnv, ctx: ExecutionContext, who: string): Promise<Response> {
  const key = sharedPageKey(request), url = new URL(request.url), path = url.pathname;
  const page = request.method === "GET" && !path.startsWith("/api/") && !!request.headers.get("accept")?.includes("text/html");
  const allowed = async () => !isSearch(url) || ((await env.SEARCH_LIMIT?.limit({ key: who }))?.success ?? true);
  const own = async () => ((await allowed()) ? renderCapped(request, maxBody(path), env, ctx) : LIMITED());
  const res = await (key ? sharedPage(key, env, ctx, allowed).then(async r => {
    // A project that is hidden from others is still there for its maker and the site's owner.
    if (r.status !== 404 || !hasSession(request.headers)) return r;
    await r.body?.cancel();
    return own();
  }) : own()).catch(e => {
    if (!page) throw e;
    console.error("page", e);
    return new Response(null, { status: 500 });
  });
  if (!page || res.status < 500) return res;
  await res.body?.cancel();
  const headers = new Headers(res.headers);
  for (const h of ["content-length", "content-encoding", "etag"]) headers.delete(h);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "no-store");
  return new Response(SORRY, { status: res.status, headers });
}

// Totals wait here for a while, so a busy moment is one or two written rows and nobody waits for it. Cloudflare lets work go on
// for 30 seconds after an answer.
const HOLD = 20_000;
let counted = new Map<string, number>(), viewed = new Map<string, number>(), writing = false;
const count = (name: string, n = 1) => void counted.set(name, (counted.get(name) ?? 0) + n);
async function writeTotals(env: CloudflareEnv) {
  const views = viewed;
  // Writing the totals costs something too.
  count("rows_written", views.size ? 2 : 1);
  const list = counted;
  counted = new Map(); viewed = new Map();
  await env.DB.batch([addTotals(env, new Date().toISOString().slice(0, 10), list), ...(views.size ? [addTotals(env, VIEWS, views)] : [])]);
}
function add(names: string[], env: CloudflareEnv, ctx: ExecutionContext, ms?: number) {
  for (const n of names) count(n);
  if (ms !== undefined) count("ms", ms), count("timed");
  if (writing) return;
  writing = true;
  ctx.waitUntil((async () => {
    await new Promise(r => setTimeout(r, HOLD));
    writing = false;
    await writeTotals(env);
  })().catch(e => console.error("totals", e)));
}

// The same bindings, with everything that is asked of them counted.
const counters = new WeakMap<object, CloudflareEnv>();
function measured(env: CloudflareEnv): CloudflareEnv {
  const known = counters.get(env) ?? counting(env, count);
  counters.set(env, known);
  return known;
}

// Who a session or an AI app's link belongs to, remembered for a minute. Only used to count requests: whether someone may do
// something is always checked again by the app.
const people = new Map<string, { who: string | null; until: number }>();
async function whoIs(key: ReturnType<typeof keyOf>, ip: string, env: CloudflareEnv): Promise<string | null> {
  if (!key) return null;
  const hash = await hex(new TextEncoder().encode(key.token));
  const known = people.get(hash);
  if (known && known.until > Date.now()) return known.who;
  // Made-up keys would each cost a question to the database, so an address may only try so many.
  if ((await env.PERSON_LIMIT?.limit({ key: `unknown ${ip}` }))?.success === false) return null;
  const sql = key.kind === "app" ? "SELECT user_id AS id FROM ai_connections WHERE token_hash = ?1" : "SELECT user_id AS id FROM sessions WHERE id = ?1 AND expires_at > ?2";
  try {
    const row = await env.DB.prepare(sql).bind(...(key.kind === "app" ? [hash] : [hash, Math.floor(Date.now() / 1000)])).first<{ id: string }>();
    if (people.size > 5000) people.clear();
    people.set(hash, { who: row?.id ?? null, until: Date.now() + 60_000 });
    return row?.id ?? null;
  } catch { return null; }
}

export default {
  async fetch(request, bare, ctx) {
    const env = measured(bare);
    add(["hits"], bare, ctx);
    const url = new URL(request.url), site = new URL(env.SITE_URL);
    if (url.host !== site.host || (site.protocol === "https:" && url.protocol === "http:")) return new Response(null, { status: 308, headers: { location: site.origin + url.pathname + url.search } });
    if (!METHODS.has(request.method)) return refuse(405, "Method not allowed", { allow: [...METHODS].join(", ") });
    const agent = request.headers.get("user-agent"), blocked = isProbe(url.pathname), robot = url.pathname !== "/robots.txt" && isBadBot(agent);
    if (blocked || robot) {
      if (agent !== OWN_CHECK) add(["blocked"], bare, ctx);
      return blocked ? refuse(404, "Not found") : refuse(403, "Automated copying is not allowed.");
    }
    if (Number(request.headers.get("content-length") ?? 0) > maxBody(url.pathname)) return refuse(413, "That request is too large.");

    const raw = request.headers.get("cf-connecting-ip") ?? "local";
    const ip = raw.includes(":") ? raw.split(":").slice(0, 4).join(":") : raw;
    const writes = request.method !== "GET" && request.method !== "HEAD";
    // Everyone who is signed in has a limit of their own, so a school or a mobile network is not blocked as one person. Without
    // a real session the address is the person. A much higher limit for the whole address stays above both. AI apps reach
    // us from a few addresses that serve everybody, so a real link of theirs counts for its account alone.
    const key = keyOf(request.headers, url.pathname), account = await whoIs(key, ip, env), who = account ?? ip;
    const ok = async (...asked: (Promise<RateLimitOutcome> | undefined)[]) => (await Promise.all(asked)).every(r => r?.success !== false);
    // What one person sends too much is refused first, so it does not use up what the address has for everyone.
    const within = (await ok(env.PERSON_LIMIT?.limit({ key: who }), writes ? env.PERSON_WRITE_LIMIT?.limit({ key: who }) : undefined))
      && ((account && key?.kind === "app") || (await ok(env.EDGE_LIMIT?.limit({ key: ip }), writes ? env.WRITE_LIMIT?.limit({ key: ip }) : undefined)));
    if (!within) {
      add(["limited"], bare, ctx);
      return LIMITED();
    }

    const signIn = signInFirst(request, url.pathname);
    if (signIn) return new Response(null, { status: 307, headers: { location: signIn, "cache-control": "no-store" } });

    const from = Date.now(), elsewhere = madeUp(url.pathname);
    const ask = (path: string) => {
      const headers = new Headers(request.headers);
      headers.delete("content-length");
      return answer(new Request(url.origin + path, { method: request.method, headers }), env, ctx, who);
    };
    // Without a session nobody can be the owner, so a page is not even started: the time it takes would give it away.
    let res = await (elsewhere === "/none" && !hasSession(request.headers) ? ask(elsewhere) : answer(request, env, ctx, who));
    // The dashboard answers its owner in JSON and refuses everyone else without it, or with "method not allowed". Strangers
    // then get the very page an address nobody made would give, so nothing shows that the dashboard is there.
    // The same goes for a page that failed: only the owner's own sign-in could say more, and it could not be read.
    const status = res.status;
    if (elsewhere && (status === 404 || status === 405 || status >= 500) && !res.headers.get("content-type")?.startsWith("application/json")) {
      await res.body?.cancel();
      res = await ask(elsewhere);
    }
    // A new announcement shows at once, at least from this copy of the site. The others follow within a minute.
    if (writes && res.ok && url.pathname.startsWith("/api/admin/announcements")) notice = null;
    if (agent !== OWN_CHECK) {
      // Someone who is signed in is counted by the answer about them, which knows whether the project is their own.
      const seen = res.headers.get("x-epixo-view") ?? (request.method === "GET" && res.status === 200 && !hasSession(request.headers) && !request.headers.has("next-router-prefetch") ? projectOf(url.pathname) : null);
      if (seen) viewed.set(seen, (viewed.get(seen) ?? 0) + 1);
    }
    if (res.headers.has("x-epixo-view") || (needsHint(request.headers) && res.headers.get("content-type")?.startsWith("text/html"))) {
      res = new Response(res.body, res);
      res.headers.delete("x-epixo-view");
      if (needsHint(request.headers)) res.headers.append("set-cookie", `${HINT}=1; Path=/; Max-Age=2592000; SameSite=Lax${site.protocol === "https:" ? "; Secure" : ""}`);
    }
    if (!url.pathname.startsWith("/_next/") && agent !== OWN_CHECK) add(tallies(request.method, url.pathname, status >= 500 ? status : res.status, res.headers.get("content-type"), request.headers.get("referer")), bare, ctx, Date.now() - from);
    return res;
  },

  async scheduled(_event, bare) {
    const env = measured(bare), t = Math.floor(Date.now() / 1000);
    const tidy = (e: CloudflareEnv) => e.DB.batch([
      e.DB.prepare("DELETE FROM rate WHERE reset_at <= ?").bind(t),
      e.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(t),
      // An invitation nobody answered in 30 days.
      e.DB.prepare("DELETE FROM team_members WHERE joined_at IS NULL AND created_at <= ?").bind(t - 30 * 86400),
      e.DB.prepare("DELETE FROM security_events WHERE at <= ?").bind(t - 90 * 86400),
      e.DB.prepare("DELETE FROM active_days WHERE day < date(?, 'unixepoch')").bind(t - 90 * 86400),
      e.DB.prepare("DELETE FROM browser_errors WHERE day < date(?, 'unixepoch')").bind(t - 90 * 86400),
      ...["counts", "totals"].map(table => e.DB.prepare(`DELETE FROM ${table} WHERE day < date(?, 'unixepoch')`).bind(t - 400 * 86400)),
    ]);
    // One after another, because a file must not be tidied away while it is being moved. One that fails does not hold up the
    // others. The backups come last: they take the longest, so if Cloudflare ever stops one, everything else is done.
    for (const job of [tidy, addViews, rankPosts, sweep, moveVersions, checkBackup, dailyBackup]) await job(env).catch(e => console.error(job.name, e));
    await writeTotals(bare).catch(e => console.error("totals", e));
  },
} satisfies ExportedHandler<CloudflareEnv>;
