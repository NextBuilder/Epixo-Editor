// @ts-ignore Built by `npm run cf:build`.
import app from "./.open-next/worker.js";
import { METHODS, isBadBot, isProbe, maxBody, sharedPageKey, withNonce } from "./src/lib/edge";

const FRESH = 60, STALE = 600, KEEP = 60;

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

type Copy = { body: ArrayBuffer; headers: [string, string][]; at: number; refreshing?: boolean };

// The Cache API does nothing on workers.dev addresses, so each running copy of the site also remembers recent pages itself.
const memory = new Map<string, Copy>();

function remember(id: string, copy: Copy) {
  memory.delete(id);
  memory.set(id, copy);
  if (memory.size > KEEP) memory.delete(memory.keys().next().value!);
}

async function recall(id: string, cache: Cache): Promise<Copy | null> {
  const copy = memory.get(id);
  if (copy && Date.now() - copy.at < STALE * 1000) return copy;
  const stored = await cache.match(id);
  if (!stored) return null;
  const found = { body: await stored.arrayBuffer(), headers: [...stored.headers], at: Number(stored.headers.get("x-rendered")) };
  remember(id, found);
  return found;
}

// Signed-out visitors share one copy of each public page: served at once, and refreshed in the background after a minute.
async function sharedPage(key: string, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const id = `${key}${key.includes("?") ? "&" : "?"}__v=${env.VERSION?.id ?? "dev"}`;
  const make = async () => {
    // Only the address decides what is stored, so no header a visitor sends can change what others see.
    const res = await render(new Request(key, { headers: { accept: "text/html" } }), env, ctx);
    if (res.status !== 200 || res.headers.has("set-cookie")) {
      memory.delete(id);
      return res;
    }
    const page = new Response(res.body, res), at = Date.now();
    page.headers.set("cache-control", `public, max-age=${STALE}`);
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
  const hit = await recall(id, cache);
  if (hit && !hit.refreshing && Date.now() - hit.at > FRESH * 1000) {
    hit.refreshing = true;
    ctx.waitUntil(make().then(r => r.body?.cancel()).finally(() => { hit.refreshing = false; }));
  }
  const res = hit ? new Response(hit.body, { headers: hit.headers }) : await make();
  const out = new Response(res.body, res);
  out.headers.set("cache-control", "private, no-cache");
  out.headers.set("vary", "Cookie, Accept, RSC");
  out.headers.set("x-epixo-cache", hit ? "hit" : "miss");
  out.headers.delete("x-rendered");
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), site = new URL(env.SITE_URL);
    if (url.host !== site.host || (site.protocol === "https:" && url.protocol === "http:")) return new Response(null, { status: 308, headers: { location: site.origin + url.pathname + url.search } });
    if (!METHODS.has(request.method)) return refuse(405, "Method not allowed", { allow: [...METHODS].join(", ") });
    if (isProbe(url.pathname)) return refuse(404, "Not found");
    if (url.pathname !== "/robots.txt" && isBadBot(request.headers.get("user-agent"))) return refuse(403, "Automated copying is not allowed.");
    if (Number(request.headers.get("content-length") ?? 0) > maxBody(url.pathname)) return refuse(413, "That request is too large.");

    const raw = request.headers.get("cf-connecting-ip") ?? "local";
    const ip = raw.includes(":") ? raw.split(":").slice(0, 4).join(":") : raw;
    const writes = request.method !== "GET" && request.method !== "HEAD";
    const within = await Promise.all([env.EDGE_LIMIT?.limit({ key: ip }), writes ? env.WRITE_LIMIT?.limit({ key: ip }) : undefined]);
    if (within.some(r => r && !r.success)) return refuse(429, "Too many requests. Try again in a minute.", { "retry-after": "60" });

    const key = sharedPageKey(request);
    return key ? sharedPage(key, env, ctx) : renderCapped(request, maxBody(url.pathname), env, ctx);
  },

  async scheduled(_event, env) {
    const t = Math.floor(Date.now() / 1000);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM rate WHERE reset_at <= ?").bind(t),
      env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(t),
      // An invitation nobody answered in 30 days.
      env.DB.prepare("DELETE FROM team_members WHERE joined_at IS NULL AND created_at <= ?").bind(t - 30 * 86400),
    ]);
  },
} satisfies ExportedHandler<CloudflareEnv>;
