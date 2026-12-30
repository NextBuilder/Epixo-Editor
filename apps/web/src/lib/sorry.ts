// What a visitor sees when a page could not be made. It needs no script, no database and no other file, so it always shows.
export const SORRY = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="light dark"><title>Something went wrong · Epixo</title><style>
:root{--page:#f5f5f7;--ink:#1d1d1f;--soft:#6e6e73;--fill:rgb(0 0 0/.06);--signal:#0071e3}
@media(prefers-color-scheme:dark){:root{--page:#000;--ink:#f5f5f7;--soft:#a1a1a6;--fill:rgb(255 255 255/.12);--signal:#0a84ff}}
body{margin:0;min-height:100dvh;display:grid;place-items:center;background:var(--page);color:var(--ink);font:17px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;text-align:center}
main{padding:32px 24px;max-width:560px}h1{font-size:clamp(30px,7vw,44px);line-height:1.1;letter-spacing:-.02em;margin:0}p{color:var(--soft);margin:14px 0 30px}
a{display:inline-block;padding:11px 22px;border-radius:99px;text-decoration:none;font-size:16px;margin:4px;background:var(--fill);color:var(--ink)}a.go{background:var(--signal);color:#fff}
</style></head><body><main><h1>This page could not load</h1><p>Something went wrong on our side. Nothing you saved is lost. Try again in a moment.</p><a class="go" href="">Try again</a><a href="/">Home</a></main></body></html>`;
