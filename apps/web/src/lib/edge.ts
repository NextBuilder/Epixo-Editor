// Decisions the front door makes about a request before the app runs. Kept free of Cloudflare types so they can be tested.

const PROBE = /\/\.(?!well-known\/)|^\/(wp-|wordpress|phpmyadmin|cgi-bin|vendor\/|actuator|solr|_ignition)|\.(php\d?|aspx?|jsp|cgi|env|sql|bak|ini|yml|yaml|log)$/i;

// Addresses only vulnerability scanners ask for, and the image resizer, which Epixo does not use.
export const isProbe = (path: string) => PROBE.test(path) || path.startsWith("/_next/image") || path.startsWith("/cdn-cgi/image");

// Vulnerability scanners, and crawlers that copy whole sites to sell the data or train AI. Search engines, link previews
// and the AI apps people connect to Epixo are not here.
export const COPY_BOTS = ["GPTBot", "ClaudeBot", "CCBot", "Bytespider", "Amazonbot", "meta-externalagent", "Diffbot", "ImagesiftBot", "Omgilibot", "DataForSeoBot", "AhrefsBot", "SemrushBot", "MJ12bot", "BLEXBot"];
const BAD_AGENT = new RegExp(`\\b(${COPY_BOTS.join("|")}|sqlmap|nikto|nuclei|wpscan|masscan|zgrab|nmap|dirbuster|gobuster|feroxbuster|acunetix|nessus|openvas|httrack|webcopier)\\b`, "i");
export const isBadBot = (agent: string | null) => BAD_AGENT.test(agent ?? "");

// The hourly check of the live site (scripts/smoke.mjs). It is left out of the totals on the dashboard, which count people.
export const OWN_CHECK = "epixo-check";

export const METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]);

export const maxBody = (path: string) => (/^\/api\/projects\/[^/]+\/publish$/.test(path) ? 40_000_000 : 5_000_000);

// What a finished request adds to today's totals on the owner's dashboard: how often something happened, never who did it.
export function tallies(method: string, path: string, status: number, type: string | null, from?: string | null): string[] {
  const out = ["request"], ok = status < 400;
  // 503 is a feature the owner paused, and 507 an account that is full. Neither is a fault.
  if (status >= 500 && status !== 503 && status !== 507) out.push("error");
  if (!ok) return out;
  if (method === "GET" && type?.startsWith("text/html") && !/^\/(api|admin)(\/|$)/.test(path)) out.push("visit");
  // The editor is a plain file served without running this code, so it is counted when it asks who is signed in.
  if (method === "GET" && path === "/api/me" && /^https?:\/\/[^/]+\/editor(\/|\?|$)/.test(from ?? "")) out.push("editor");
  if (method === "PUT" && /^\/api\/projects\/[^/]+$/.test(path)) out.push("saved");
  if (method === "POST" && /^\/api\/projects\/[^/]+\/publish$/.test(path)) out.push("published");
  if (method === "GET" && /^\/api\/posts\/[^/]+\/project$/.test(path)) out.push("opened");
  if (method === "POST" && /^\/api\/mcp(\/|$)/.test(path)) out.push("ai-apps");
  return out;
}

// The address of a made-up page beside the dashboard's, or null for every other address. What it answers is what strangers get.
export function madeUp(path: string): string | null {
  try { path = decodeURIComponent(path); } catch {}
  return /^\/api\/admin(\/|$)/.test(path) ? "/api/none" : /^\/admin(\/|$)/.test(path) ? "/none" : null;
}

// Adds a one-time code to the script rule of a Content Security Policy.
export const withNonce = (policy: string, nonce: string) => policy.replace("script-src 'self'", `script-src 'self' 'nonce-${nonce}'`);

const PRIVATE = /^\/(api|admin|login|dashboard|settings|notifications|saved|connect|teams|s)(\/|$)/;
// The only address options that change these pages. Anything else is dropped, so made-up ones cannot get past the shared copy.
const FILTERS: Record<string, string[]> = { "/community": ["after", "brand", "q", "sort", "tag"], "/makers": ["all", "q", "skill", "type"] };
const SESSION = /(?:^|;\s*)(?:__Host-)?epx_session=([^;\s]*)/;
export const hasSession = (h: Headers) => SESSION.test(h.get("cookie") ?? "");

// Says only that this browser signed in at some time, so pages know whether asking who it is makes sense. Scripts can read
// and change it, so it never decides what anyone may see or do.
export const HINT = "epx_in";
export const needsHint = (h: Headers) => hasSession(h) && !new RegExp(`(?:^|;\\s*)${HINT}=1`).test(h.get("cookie") ?? "");

// The key a request comes with: a session, or the link of an AI app. Whether it is a real one is not known yet.
export function keyOf(h: Headers, path: string): { kind: "session" | "app"; token: string } | null {
  const app = /^\/api\/mcp(?:\/([^/]+))?\/?$/.exec(path);
  if (app) {
    const token = app[1] ?? /^Bearer (\S+)$/.exec(h.get("authorization") ?? "")?.[1];
    return token ? { kind: "app", token } : null;
  }
  const token = SESSION.exec(h.get("cookie") ?? "")?.[1];
  return token && token.length >= 20 ? { kind: "session", token } : null;
}

// A published project. Everyone sees the same page, and what belongs to the person looking at it is asked for separately.
export const projectOf = (path: string) => /^\/community\/([a-z0-9_-]{1,40})\/?$/i.exec(path)?.[1] ?? null;
// Pages and lists that search the database for words someone typed.
export const isSearch = (u: URL) => /^\/(community|makers|api\/posts)\/?$/.test(u.pathname) && !!(u.searchParams.get("q")?.trim() || u.searchParams.get("skill")?.trim() || u.searchParams.get("tag")?.trim());

// Pages about one person. Without a session there is nothing to make, so the visitor goes straight to the sign-in page.
export const signInFirst = (req: { method: string; headers: Headers }, path: string) =>
  req.method === "GET" && !req.headers.has("rsc") && !hasSession(req.headers) && /^\/(dashboard|saved|notifications|settings)\/?$/.test(path) ? `/login?next=${path.replace(/\/$/, "")}` : null;

// Pages that never ask who is looking: those finished at build time, the homepage and the page of one display. A unit test
// checks that none of them does.
export const isForAll = (path: string) => /^\/((boards|docs)(\/[\w.-]+)?|library|pricing|privacy|templates|terms)?\/?$/.test(path);

// The address to store a page under when every signed-out visitor sees the same thing, or null when it must not be shared.
// A project's page and those above are the same for people who are signed in, too.
export function sharedPageKey(req: { method: string; url: string; headers: Headers }): string | null {
  const u = new URL(req.url);
  if (req.method !== "GET" || (hasSession(req.headers) && !projectOf(u.pathname) && !isForAll(u.pathname))) return null;
  if (u.pathname.startsWith("/_next/") || PRIVATE.test(u.pathname) || /\.\w+$/.test(u.pathname)) return null;
  if (!(req.headers.get("accept") ?? "").includes("text/html") || req.headers.has("rsc") || u.searchParams.has("_rsc")) return null;
  const path = u.pathname.replace(/(.)\/$/, "$1"), kept = new URLSearchParams();
  for (const name of FILTERS[path] ?? []) {
    const value = u.searchParams.get(name)?.trim().slice(0, 80);
    if (value) kept.set(name, value);
  }
  return u.origin + (kept.size ? `${path}?${kept}` : FILTERS[path] ? path : u.pathname);
}
