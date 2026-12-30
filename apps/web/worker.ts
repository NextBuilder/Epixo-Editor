// @ts-ignore Built by `npm run cf:build`.
import app from "./.open-next/worker.js";
import { moveVersions } from "./src/lib/archive";
import { checkBackup, dailyBackup } from "./src/lib/backup";
import { sweep } from "./src/lib/leftovers";
import { SORRY } from "./src/lib/sorry";
import { METHODS, OWN_CHECK, hasSession, isBadBot, isProbe, madeUp, maxBody, sharedPageKey, signInFirst, tallies, withNonce } from "./src/lib/edge";

// Seconds: when a page is refreshed behind the scenes, when a visitor waits for a new one, and how long the last good one is
// kept in case none can be made.
const FRESH = 60, STALE = 600, SPARE = 86400;
const KEEP = 60;

const refuse = (status: number, text: string, headers: Record<string, string> = {}) =>
  new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });

// Only scripts carrying this answer's own one-time code may run, so code slipped into a page does nothing.
async function render(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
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
  // Pages made at build time hold nothing from visitors, so their scripts get the code here.
  if (!res.headers.has("x-nextjs-prerender")) return page;
  return new HTMLRewriter().on("script", { element: el => void el.setAttribute("nonce", nonce) }).transform(page);
}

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

type Copy = { body: ArrayBuffer; headers: [string, string][]; at: number; refreshing?: boolean; wait?: number };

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
  const found = { body: await stored.arrayBuffer(), headers: [...stored.headers], at: Number(stored.headers.get("x-rendered")) };
  remember(id, found);
  return found;
}

// Signed-out visitors share one copy of each public page: served at once, and refreshed in the background after a minute.
// After ten minutes a visitor waits for a new one, and gets the last good copy only when it cannot be made.
async function sharedPage(key: string, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const id = `${key}${key.includes("?") ? "&" : "?"}__v=${env.VERSION?.id ?? "dev"}`;
  const make = async () => {
    // Only the address decides what is stored, so no header a visitor sends can change what others see.
    const res = await render(new Request(key, { headers: { accept: "text/html" } }), env, ctx).catch(e => { console.error("page", e); return new Response(null, { status: 500 }); });
    if (res.status === 404 || res.status === 410) {
      memory.delete(id);
      ctx.waitUntil(cache.delete(id));
    }
    if (res.status !== 200 || res.headers.has("set-cookie")) return res;
    const page = new Response(res.body, res), at = Date.now();
    page.headers.set("cache-control", `public, max-age=${SPARE}`);
    page.headers.set("x-rendered", String(at));
    page.headers.delete("vary");
    const spare = page.clone();
    ctx.waitUntil((async () => {
      const body = await spare.arrayBuffer(), headers = [...spare.headers];
      remember(id, { body, headers, at });
      await cache.put(id, new Response(body, { headers }));
    })());
    return page;
  };
  const hit = await recall(id, cache), age = hit ? Date.now() - hit.at : 0;
  let made: Response | null = null;
  if (!hit) made = await make();
  else if (age > FRESH * 1000 && !hit.refreshing && Date.now() > (hit.wait ?? 0)) {
    hit.refreshing = true;
    // After a fault, the next try waits a little, so a broken database is not asked by every visitor.
    const next = make().then(r => { if (r.status >= 500) hit.wait = Date.now() + 5000; return r; }).finally(() => { hit.refreshing = false; });
    if (age <= STALE * 1000) ctx.waitUntil(next.then(r => r.body?.cancel()));
    else {
      made = await next;
      if (made.status >= 500) made = (await made.body?.cancel(), null);
    }
  }
  const res = made ?? new Response(hit!.body, { headers: hit!.headers });
  const out = new Response(res.body, res);
  out.headers.set("cache-control", "private, no-cache");
  out.headers.set("vary", "Cookie, Accept, RSC");
  out.headers.set("x-epixo-cache", made ? "miss" : "hit");
  out.headers.delete("x-rendered");
  return out;
}

// A page that failed is answered with one that needs nothing to work. Apps, scripts and pictures keep the answer they got.
async function answer(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
  const key = sharedPageKey(request), path = new URL(request.url).pathname;
  const page = request.method === "GET" && !path.startsWith("/api/") && !!request.headers.get("accept")?.includes("text/html");
  const res = await (key ? sharedPage(key, env, ctx) : renderCapped(request, maxBody(path), env, ctx)).catch(e => {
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

// Totals wait here for a few seconds, so a busy moment is one write to the database and nobody waits for it.
let counted = new Map<string, number>(), writing = false;
function add(names: string[], env: CloudflareEnv, ctx: ExecutionContext, ms?: number) {
  for (const n of names) counted.set(n, (counted.get(n) ?? 0) + 1);
  if (ms !== undefined) {
    counted.set("ms", (counted.get("ms") ?? 0) + ms);
    counted.set("timed", (counted.get("timed") ?? 0) + 1);
  }
  if (writing) return;
  writing = true;
  ctx.waitUntil((async () => {
    await new Promise(r => setTimeout(r, 5000));
    const list = counted, day = new Date().toISOString().slice(0, 10);
    counted = new Map();
    writing = false;
    await env.DB.batch([...list].map(([name, n]) => env.DB.prepare("INSERT INTO counts (day, name, n) VALUES (?1, ?2, ?3) ON CONFLICT(day, name) DO UPDATE SET n = n + ?3").bind(day, name, n)));
  })().catch(() => { writing = false; }));
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), site = new URL(env.SITE_URL);
    if (url.host !== site.host || (site.protocol === "https:" && url.protocol === "http:")) return new Response(null, { status: 308, headers: { location: site.origin + url.pathname + url.search } });
    if (!METHODS.has(request.method)) return refuse(405, "Method not allowed", { allow: [...METHODS].join(", ") });
    const agent = request.headers.get("user-agent"), blocked = isProbe(url.pathname), robot = url.pathname !== "/robots.txt" && isBadBot(agent);
    if (blocked || robot) {
      if (agent !== OWN_CHECK) add(["blocked"], env, ctx);
      return blocked ? refuse(404, "Not found") : refuse(403, "Automated copying is not allowed.");
    }
    if (Number(request.headers.get("content-length") ?? 0) > maxBody(url.pathname)) return refuse(413, "That request is too large.");

    const raw = request.headers.get("cf-connecting-ip") ?? "local";
    const ip = raw.includes(":") ? raw.split(":").slice(0, 4).join(":") : raw;
    const writes = request.method !== "GET" && request.method !== "HEAD";
    const within = await Promise.all([env.EDGE_LIMIT?.limit({ key: ip }), writes ? env.WRITE_LIMIT?.limit({ key: ip }) : undefined]);
    if (within.some(r => r && !r.success)) {
      add(["limited"], env, ctx);
      return refuse(429, "Too many requests. Try again in a minute.", { "retry-after": "60" });
    }

    const signIn = signInFirst(request, url.pathname);
    if (signIn) return new Response(null, { status: 307, headers: { location: signIn, "cache-control": "no-store" } });

    const from = Date.now(), elsewhere = madeUp(url.pathname);
    const ask = (path: string) => {
      const headers = new Headers(request.headers);
      headers.delete("content-length");
      return answer(new Request(url.origin + path, { method: request.method, headers }), env, ctx);
    };
    // Without a session nobody can be the owner, so a page is not even started: the time it takes would give it away.
    let res = await (elsewhere === "/none" && !hasSession(request.headers) ? ask(elsewhere) : answer(request, env, ctx));
    // The dashboard answers its owner in JSON and refuses everyone else without it, or with "method not allowed". Strangers
    // then get the very page an address nobody made would give, so nothing shows that the dashboard is there.
    // The same goes for a page that failed: only the owner's own sign-in could say more, and it could not be read.
    const status = res.status;
    if (elsewhere && (status === 404 || status === 405 || status >= 500) && !res.headers.get("content-type")?.startsWith("application/json")) {
      await res.body?.cancel();
      res = await ask(elsewhere);
    }
    if (!url.pathname.startsWith("/_next/") && agent !== OWN_CHECK) add(tallies(request.method, url.pathname, status >= 500 ? status : res.status, res.headers.get("content-type"), request.headers.get("referer")), env, ctx, Date.now() - from);
    return res;
  },

  async scheduled(_event, env) {
    const t = Math.floor(Date.now() / 1000);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM rate WHERE reset_at <= ?").bind(t),
      env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(t),
      // An invitation nobody answered in 30 days.
      env.DB.prepare("DELETE FROM team_members WHERE joined_at IS NULL AND created_at <= ?").bind(t - 30 * 86400),
      env.DB.prepare("DELETE FROM security_events WHERE at <= ?").bind(t - 90 * 86400),
      env.DB.prepare("DELETE FROM active_days WHERE day < date(?, 'unixepoch')").bind(t - 90 * 86400),
      env.DB.prepare("DELETE FROM browser_errors WHERE day < date(?, 'unixepoch')").bind(t - 90 * 86400),
      env.DB.prepare("DELETE FROM counts WHERE day < date(?, 'unixepoch')").bind(t - 400 * 86400),
    ]);
    // One after another, because a file must not be tidied away while it is being moved. One that fails does not hold up the others.
    for (const job of [sweep, dailyBackup, checkBackup, moveVersions]) await job(env).catch(e => console.error(job.name, e));
  },
} satisfies ExportedHandler<CloudflareEnv>;
