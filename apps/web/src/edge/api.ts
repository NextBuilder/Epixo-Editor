// @ts-ignore Built by `npm run cf:build`.
import { runWithCloudflareRequestContext } from "../../.open-next/cloudflare/init.js";
import rules from "../../public/_headers";
import { withRequest } from "./next-headers";

// The API answers from here, without starting the Next.js server, which takes ten times the processor time. Left to Next.js:
// the dashboard, which must be refused exactly like a made-up address, and signing in, which sets cookies and redirects.
type Ctx = { params: Promise<Record<string, string | string[]>> };
type Handler = (req: Request, ctx: Ctx) => Response | Promise<Response>;
type Route = Partial<Record<string, Handler>>;
const load = (route: () => Promise<unknown>) => route as () => Promise<Route>;
export const ROUTES: Record<string, () => Promise<Route>> = {
  "/api/comments/[id]": load(() => import("../app/api/comments/[id]/route")),
  "/api/connections": load(() => import("../app/api/connections/route")),
  "/api/connections/[id]": load(() => import("../app/api/connections/[id]/route")),
  "/api/errors": load(() => import("../app/api/errors/route")),
  "/api/health": load(() => import("../app/api/health/route")),
  "/api/hire": load(() => import("../app/api/hire/route")),
  "/api/hire/[id]": load(() => import("../app/api/hire/[id]/route")),
  "/api/links/[key]": load(() => import("../app/api/links/[key]/route")),
  "/api/mcp": load(() => import("../app/api/mcp/route")),
  "/api/mcp/[token]": load(() => import("../app/api/mcp/[token]/route")),
  "/api/me": load(() => import("../app/api/me/route")),
  "/api/me/avatar": load(() => import("../app/api/me/avatar/route")),
  "/api/me/export": load(() => import("../app/api/me/export/route")),
  "/api/media/[...key]": load(() => import("../app/api/media/[...key]/route")),
  "/api/notifications": load(() => import("../app/api/notifications/route")),
  "/api/parts": load(() => import("../app/api/parts/route")),
  "/api/parts/[id]": load(() => import("../app/api/parts/[id]/route")),
  "/api/posts": load(() => import("../app/api/posts/route")),
  "/api/posts/[id]": load(() => import("../app/api/posts/[id]/route")),
  "/api/posts/[id]/comments": load(() => import("../app/api/posts/[id]/comments/route")),
  "/api/posts/[id]/like": load(() => import("../app/api/posts/[id]/like/route")),
  "/api/posts/[id]/me": load(() => import("../app/api/posts/[id]/me/route")),
  "/api/posts/[id]/project": load(() => import("../app/api/posts/[id]/project/route")),
  "/api/posts/[id]/report": load(() => import("../app/api/posts/[id]/report/route")),
  "/api/posts/[id]/save": load(() => import("../app/api/posts/[id]/save/route")),
  "/api/projects": load(() => import("../app/api/projects/route")),
  "/api/projects/[id]": load(() => import("../app/api/projects/[id]/route")),
  "/api/projects/[id]/link": load(() => import("../app/api/projects/[id]/link/route")),
  "/api/projects/[id]/publish": load(() => import("../app/api/projects/[id]/publish/route")),
  "/api/projects/[id]/rev": load(() => import("../app/api/projects/[id]/rev/route")),
  "/api/projects/[id]/transfer": load(() => import("../app/api/projects/[id]/transfer/route")),
  "/api/projects/[id]/versions": load(() => import("../app/api/projects/[id]/versions/route")),
  "/api/projects/[id]/versions/[version]": load(() => import("../app/api/projects/[id]/versions/[version]/route")),
  "/api/teams": load(() => import("../app/api/teams/route")),
  "/api/teams/[id]": load(() => import("../app/api/teams/[id]/route")),
  "/api/teams/[id]/join": load(() => import("../app/api/teams/[id]/join/route")),
  "/api/teams/[id]/members": load(() => import("../app/api/teams/[id]/members/route")),
  "/api/users/[handle]/follow": load(() => import("../app/api/users/[handle]/follow/route")),
  "/api/users/[handle]/hire": load(() => import("../app/api/users/[handle]/hire/route")),
  "/api/waitlist": load(() => import("../app/api/waitlist/route")),
};

const NAMES = Object.keys(ROUTES).map(name => ({ name, parts: name.split("/").slice(2) }));
// Anything unusual in an address, such as a slash at the end or a percent sign, is Next.js's to judge.
export function routeOf(path: string): { name: string; params: Record<string, string | string[]> } | null {
  if (!/^\/api(\/[\w.~@:-]+)+$/.test(path)) return null;
  const given = path.split("/").slice(2);
  for (const { name, parts } of NAMES) {
    const rest = parts.at(-1)!.startsWith("[...");
    if (rest ? given.length < parts.length : given.length !== parts.length) continue;
    const params: Record<string, string | string[]> = {};
    if (parts.every((p, i) => (p.startsWith("[...") ? (params[p.slice(4, -1)] = given.slice(i)) : p.startsWith("[") ? (params[p.slice(1, -1)] = given[i]) : p === given[i]))) return { name, params };
  }
  return null;
}

// The security headers for every answer: the first block of public/_headers, which next.config.ts reads for the pages.
const SECURITY = rules.split(/\n\s*\n/)[0].split("\n").slice(1).map(line => [line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1).trim()] as const);

export async function api(req: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response | null> {
  const found = routeOf(new URL(req.url).pathname);
  if (!found) return null;
  const route = await ROUTES[found.name](), head = req.method === "HEAD" && !route.HEAD, handler = route[head ? "GET" : req.method];
  const answer: Response = !handler ? new Response(null, { status: 405 }) : await runWithCloudflareRequestContext(req, env, ctx, () =>
    withRequest(req, async () => {
      try { return await handler(req, { params: Promise.resolve(found.params) }); } catch (e) {
        console.error(found.name, e);
        return new Response("Internal Server Error", { status: 500 });
      }
    }));
  const res = new Response(head ? null : answer.body, answer);
  for (const [name, value] of SECURITY) if (!res.headers.has(name)) res.headers.set(name, value);
  if (!res.headers.has("cache-control")) res.headers.set("cache-control", "no-store");
  return res;
}
