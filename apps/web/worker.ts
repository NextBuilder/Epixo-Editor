// @ts-ignore Built by `npm run cf:build`.
import app from "./.open-next/worker.js";
import { METHODS, isProbe, maxBody, sharedPageKey } from "./src/lib/edge";

const FRESH = 60, STALE = 600;

const refuse = (status: number, text: string, headers: Record<string, string> = {}) =>
  new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers } });

// Signed-out visitors share one copy of each public page: served at once, and refreshed in the background after a minute.
async function sharedPage(key: string, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
  const cache = (caches as unknown as { default: Cache }).default;
  const id = new Request(`${key}${key.includes("?") ? "&" : "?"}__v=${env.VERSION?.id ?? "dev"}`);
  const render = async () => {
    // Only the address decides what is stored, so no header a visitor sends can change what others see.
    const res: Response = await app.fetch(new Request(key, { headers: { accept: "text/html" } }), env, ctx);
    if (res.status !== 200 || res.headers.has("set-cookie")) return res;
    const copy = new Response(res.body, res);
    copy.headers.set("cache-control", `public, max-age=${STALE}`);
    copy.headers.set("x-rendered", String(Date.now()));
    copy.headers.delete("vary");
    ctx.waitUntil(cache.put(id, copy.clone()));
    return copy;
  };
  const hit = await cache.match(id);
  if (hit && Date.now() - Number(hit.headers.get("x-rendered")) > FRESH * 1000) ctx.waitUntil(render().then(r => r.body?.cancel()));
  const res = hit ?? (await render());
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
    if (url.host !== site.host) return new Response(null, { status: 308, headers: { location: site.origin + url.pathname + url.search } });
    if (!METHODS.has(request.method)) return refuse(405, "Method not allowed", { allow: [...METHODS].join(", ") });
    if (isProbe(url.pathname)) return refuse(404, "Not found");
    if (Number(request.headers.get("content-length") ?? 0) > maxBody(url.pathname)) return refuse(413, "That request is too large.");

    const raw = request.headers.get("cf-connecting-ip") ?? "local";
    const ip = raw.includes(":") ? raw.split(":").slice(0, 4).join(":") : raw;
    const writes = request.method !== "GET" && request.method !== "HEAD";
    const within = await Promise.all([env.EDGE_LIMIT?.limit({ key: ip }), writes ? env.WRITE_LIMIT?.limit({ key: ip }) : undefined]);
    if (within.some(r => r && !r.success)) return refuse(429, "Too many requests. Try again in a minute.", { "retry-after": "60" });

    const key = sharedPageKey(request);
    return key ? sharedPage(key, env, ctx) : app.fetch(request, env, ctx);
  },

  async scheduled(_event, env) {
    const t = Math.floor(Date.now() / 1000);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM rate WHERE reset_at <= ?").bind(t),
      env.DB.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(t),
    ]);
  },
} satisfies ExportedHandler<CloudflareEnv>;
