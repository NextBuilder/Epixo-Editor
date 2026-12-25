import { connectionFor, handleRpc } from "./mcp";
import { PAUSED } from "./settings";
import { clientIp, fail, limit, now, run, sameOrigin, settings, warn } from "./server";

// Shared by /api/mcp (token in an Authorization header) and /api/mcp/<token> (token in the link, for apps that only take a URL).
export async function serveMcp(req: Request, token: string) {
  const origin = req.headers.get("origin");
  if (origin && !(await sameOrigin(req))) return fail("Cross-site request blocked", 403);
  const s = await settings();
  if (s.read_only || !s.connections) return fail(PAUSED.connections, 503);
  const c = await connectionFor(token);
  if (!c && (await limit(`mcp-refused:${clientIp(req)}`, 3, 3600))) await warn("bad-key", req, "", "AI connection");
  if (!c) return fail("This link is not valid any more. Make a new one at /connect.", 401);
  const raw = await req.text();
  if (raw.length > 1_000_000) return fail("That request is too large.", 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const many = Array.isArray(body);
  const list = (many ? (body as unknown[]) : [body]).slice(0, 20);
  if (!(await limit(`mcp:${c.id}`, 240, 60, Math.max(1, list.length)))) return fail("Too many requests. Try again in a minute.", 429);
  if (list.some(m => (m as { method?: string })?.method === "initialize")) await run("UPDATE ai_connections SET last_used_at = ? WHERE id = ?", now(), c.id);
  const out = [];
  for (const m of list) {
    const r = await handleRpc(c, m);
    if (r) out.push(r);
  }
  if (!out.length) return new Response(null, { status: 202 });
  return new Response(JSON.stringify(many ? out : out[0]), { headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

export const notAllowed = () => new Response(null, { status: 405, headers: { allow: "POST" } });
