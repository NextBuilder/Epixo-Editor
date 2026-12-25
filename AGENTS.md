# Engineering rules

Guidance for anyone changing this codebase.

- Run `npm run check` before every commit. Run `tests/verify.sh` when `apps/editor/core.js`, `runtime/` or `tests/` change.
- `apps/editor/` has no build step and no framework. Keep it that way. Logic belongs in `core.js` with a test in `tests/unit/`.
- Never edit a migration that has shipped. Add a new numbered file in `apps/web/migrations/`, and apply it to the live database before pushing: publishing does not.
- Never commit secrets or local settings files.
- A project from anywhere outside the open editor goes through `cleanProject` in `core.js` before it is shown, exported or shared. A new widget field must be added there too.
- Keep the security model intact: same-origin checks on every change, rate limits, Zod validation of every input, the Content Security Policy, hashed session tokens, and no test sign-in on HTTPS.
- All animation goes through `apps/web/src/app/motion.css` and must respect reduced motion.
- The editor has no AI of its own. AI apps connect over MCP (`apps/mcp`, `/api/mcp`) and share `AI_TOOLS` in `core.js`. A built-in version is reserved for Epixo Editor Pro.
- `brand` is the name on a display. Never call a brand a maker or manufacturer. A manufacturer goes in `MADE_BY` in `core.js`, only with a link to an official document for that product.
- Interface text is plain, friendly English in sentence case, written for beginners.
- Code is simple and direct, with comments only where the code cannot speak for itself.
- The drawing studio is `apps/editor/studio/`, loaded only when someone opens it: `pixels.js` works on pixels, `code.js` writes code for display libraries, and `studio.js` is the interface. The first two run in Node and are tested in `tests/unit/`. Run `tests/e2e/studio.mjs` when any of them change.
- Next.js 16.4 needs `@opennextjs/cloudflare` 1.20.13 or newer, and 16.5 needs 1.21.2 or newer, so upgrade them together; CI smoke-tests every page.
- `apps/web/worker.ts` runs before Next.js: one address, probe blocking, rate limits, and the copy of public pages that signed-out visitors share. A page that shows anything personal to signed-out visitors, or must run on every visit, belongs in `PRIVATE` in `src/lib/edge.ts`.
- Use `@/components/link` instead of `next/link`, so pages load ahead only when someone points at a link.
- `/admin` and `/api/admin`: every page starts with `adminPage`, every route with `adminGuard`, and every change goes through `audited`. The owner is `OWNER_GITHUB_ID` in `wrangler.jsonc` and nothing else. `tests/e2e/admin.mjs` proves who is refused; add new routes to its list. A new table goes in the list in `src/lib/backup.ts` unless it holds secrets.
- Security headers live in `apps/web/public/_headers` only; `next.config.ts` reads them from there. Inline scripts run only with a hash listed there or the one-time code `worker.ts` adds, so change the hash when you change one; a unit test checks it. The site's address lives in `SITE_URL` in `wrangler.jsonc` only.
- Images live in R2 when the `MEDIA` binding exists, otherwise in KV (`MEDIA_KV`). Always go through `src/lib/media.ts`.
- Every commit is authored and committed as `Kishan Pratap Singh <158418132+NextBuilder@users.noreply.github.com>`, with no co-author or session lines, pushed straight to `main`. Set this with `git config user.name` and `git config user.email` before the first commit.
