import { b64url, fromB64url } from "./encoding.ts";

const ISSUER = "https://appleid.apple.com";

type AppleKeys = { APPLE_CLIENT_ID?: string; APPLE_TEAM_ID?: string; APPLE_KEY_ID?: string; APPLE_PRIVATE_KEY?: string };

// Apple's client secret is a short-lived token signed with the .p8 key from the developer account.
export async function appleClientSecret(e: AppleKeys, now: number) {
  const der = (e.APPLE_PRIVATE_KEY ?? "").replace(/\\n/g, "").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const key = await crypto.subtle.importKey("pkcs8", fromB64url(der), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64url(JSON.stringify({ alg: "ES256", kid: e.APPLE_KEY_ID }));
  const body = b64url(JSON.stringify({ iss: e.APPLE_TEAM_ID, iat: now, exp: now + 300, aud: ISSUER, sub: e.APPLE_CLIENT_ID }));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64url(sig)}`;
}

// The token comes straight from Apple over HTTPS in answer to our signed request, so OpenID Connect lets TLS stand in
// for checking the signature (Core 3.1.3.7). Who it is from, who it is for, its age and the nonce are still checked.
export function appleClaims(idToken: string, want: { clientId: string; nonce: string; now: number }): { sub: string } | null {
  try {
    const c = JSON.parse(new TextDecoder().decode(fromB64url(idToken.split(".")[1])));
    const ok = c.iss === ISSUER && c.aud === want.clientId && c.nonce === want.nonce && typeof c.exp === "number" && c.exp > want.now && typeof c.sub === "string" && c.sub;
    return ok ? { sub: c.sub } : null;
  } catch {
    return null;
  }
}
