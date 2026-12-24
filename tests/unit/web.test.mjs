import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { isProbe, maxBody, sharedPageKey, withNonce } from "../../apps/web/src/lib/edge.ts";
import { appleClaims, appleClientSecret } from "../../apps/web/src/lib/apple.ts";
import { b64url, fromB64url } from "../../apps/web/src/lib/encoding.ts";

const SITE = "https://epixo.example";
const visit = (path, headers = {}, method = "GET") => sharedPageKey({ url: SITE + path, method, headers: new Headers({ accept: "text/html", ...headers }) });

test("scanner addresses are refused and real ones are not", () => {
  for (const p of ["/.env", "/.git/config", "/api/.env", "/wp-login.php", "/wp-admin/", "/index.php", "/backup.sql", "/config.yml", "/phpmyadmin/", "/_next/image", "/cdn-cgi/image/w=1/x"]) assert.ok(isProbe(p), p);
  for (const p of ["/", "/editor/", "/u/wp-dev", "/u/solr", "/community/abc123", "/boards/waveshare-3.5", "/.well-known/security.txt", "/api/media/posts/a/1-b.png", "/_next/static/chunks/a.js"]) assert.ok(!isProbe(p), p);
});

test("only publishing may send a large body", () => {
  assert.ok(maxBody("/api/projects/abc/publish") > maxBody("/api/ai"));
  assert.equal(maxBody("/api/projects/abc/publish/x"), maxBody("/"));
});

test("signed-out visitors share public pages", () => {
  assert.equal(visit("/"), SITE + "/");
  assert.equal(visit("/boards/x?utm_source=a"), SITE + "/boards/x");
  assert.equal(visit("/community?sort=new"), SITE + "/community?sort=new");
  assert.equal(visit("/u/kishan", { cookie: "other=1" }), SITE + "/u/kishan");
});

test("personal, private and non-page requests are never shared", () => {
  assert.equal(visit("/", { cookie: "a=1; __Host-epx_session=secret" }), null);
  assert.equal(visit("/", { cookie: "epx_session=secret" }), null);
  for (const p of ["/dashboard", "/settings", "/login?error=failed", "/api/me", "/connect", "/saved", "/notifications", "/community/abc", "/robots.txt", "/?_rsc=1"]) assert.equal(visit(p), null, p);
  assert.equal(visit("/", { rsc: "1" }), null);
  assert.equal(visit("/", { accept: "*/*" }), null);
  assert.equal(visit("/", {}, "POST"), null);
});

test("the Apple client secret is a valid ES256 token", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const der = Buffer.from(await crypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64");
  const pem = `-----BEGIN PRIVATE KEY-----\n${der.match(/.{1,64}/g).join("\n")}\n-----END PRIVATE KEY-----\n`;
  for (const key of [pem, pem.replace(/\n/g, "\\n")]) {
    const jwt = await appleClientSecret({ APPLE_CLIENT_ID: "app.epixo.web", APPLE_TEAM_ID: "TEAM123456", APPLE_KEY_ID: "KEY1234567", APPLE_PRIVATE_KEY: key }, 1000);
    const [h, b, s] = jwt.split(".");
    assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pair.publicKey, fromB64url(s), new TextEncoder().encode(`${h}.${b}`)));
    const json = x => JSON.parse(new TextDecoder().decode(fromB64url(x)));
    assert.deepEqual(json(h), { alg: "ES256", kid: "KEY1234567" });
    assert.deepEqual(json(b), { iss: "TEAM123456", iat: 1000, exp: 1300, aud: "https://appleid.apple.com", sub: "app.epixo.web" });
  }
});

test("an Apple identity is accepted only for this site, this sign-in and this moment", () => {
  const good = { iss: "https://appleid.apple.com", aud: "app.epixo.web", nonce: "n1", exp: 2000, sub: "001.abc" };
  const want = { clientId: "app.epixo.web", nonce: "n1", now: 1000 };
  const read = c => appleClaims(`x.${b64url(JSON.stringify(c))}.y`, want);
  assert.deepEqual(read(good), { sub: "001.abc" });
  for (const bad of [{ iss: "https://evil.example" }, { aud: "someone.else" }, { nonce: "n2" }, { nonce: undefined }, { exp: 999 }, { sub: "" }]) assert.equal(read({ ...good, ...bad }), null, JSON.stringify(bad));
  assert.equal(appleClaims("junk", want), null);
});

test("only the site's own inline scripts are allowed to run", () => {
  const read = file => fs.readFileSync(new URL(`../../apps/${file}`, import.meta.url), "utf8");
  const policy = read("web/public/_headers").match(/Content-Security-Policy: (.+)/)[1];
  const rule = policy.match(/script-src ([^;]+)/)[1];
  assert.ok(!/unsafe-inline|unsafe-eval'|\*|https?:/.test(rule.replace("'wasm-unsafe-eval'", "")));
  const site = read("web/src/app/layout.tsx").match(/const boot = "(.*)";/)[1];
  const editor = [...read("editor/index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.equal(editor.length, 1);
  for (const code of [site, ...editor]) assert.ok(rule.includes(`'sha256-${createHash("sha256").update(code).digest("base64")}'`), "update the hash in _headers");
  assert.ok(!/<[^>]+\son\w+=/.test(read("editor/index.html")));
  assert.match(withNonce(policy, "abc"), /script-src 'self' 'nonce-abc' /);
});
