// Prints settings for a local copy of the site: test sign-in, throwaway keys, and made-up providers instead of real ones.
// Usage: node tests/e2e/vars.mjs > apps/web/.dev.vars
import { generateKeyPairSync, randomBytes } from "node:crypto";

const apple = generateKeyPairSync("ec", { namedCurve: "P-256" }).privateKey.export({ type: "pkcs8", format: "der" }).toString("base64");
console.log(Object.entries({
  SITE_URL: "http://localhost:8787",
  DEV_LOGIN: 1,
  // Another site as far as browsers are concerned, like the real ones.
  DEV_OAUTH: "http://127.0.0.1:8799",
  DATA_KEY: randomBytes(32).toString("hex"),
  GITHUB_CLIENT_ID: "gh", GITHUB_CLIENT_SECRET: "test",
  GOOGLE_CLIENT_ID: "goo", GOOGLE_CLIENT_SECRET: "test",
  APPLE_CLIENT_ID: "app.epixo.web", APPLE_TEAM_ID: "TEAM123456", APPLE_KEY_ID: "KEY1234567", APPLE_PRIVATE_KEY: apple,
  OWNER_GOOGLE_ID: "100000000000000000001",
}).map(x => x.join("=")).join("\n"));
