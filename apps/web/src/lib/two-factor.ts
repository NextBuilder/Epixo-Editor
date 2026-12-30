// Time-based codes (RFC 6238), as every authenticator app makes them, and the sealed storage for their secret.
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32(bytes: Uint8Array) {
  let bits = 0, n = 0, out = "";
  for (const b of bytes) {
    bits = (bits << 8) | b;
    n += 8;
    while (n >= 5) out += B32[(bits >>> (n -= 5)) & 31];
    bits &= (1 << n) - 1;
  }
  return n ? out + B32[(bits << (5 - n)) & 31] : out;
}

export function fromBase32(text: string) {
  let bits = 0, n = 0;
  const out: number[] = [];
  for (const c of text.toUpperCase().replace(/[^A-Z2-7]/g, "")) {
    bits = (bits << 5) | B32.indexOf(c);
    n += 5;
    if (n >= 8) out.push((bits >>> (n -= 8)) & 255);
    bits &= (1 << n) - 1;
  }
  return new Uint8Array(out);
}

export const newSecret = () => base32(crypto.getRandomValues(new Uint8Array(20)));

export async function codeAt(secret: string, step: number) {
  const key = await crypto.subtle.importKey("raw", fromBase32(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const time = new DataView(new ArrayBuffer(8));
  time.setUint32(0, Math.floor(step / 2 ** 32));
  time.setUint32(4, step % 2 ** 32);
  const mac = new DataView(await crypto.subtle.sign("HMAC", key, time.buffer));
  return String((mac.getUint32(mac.getUint8(19) & 15) & 0x7fffffff) % 1e6).padStart(6, "0");
}

export function sameText(a: string, b: string) {
  let d = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

// The step a code belongs to, or null. A code works for one step either side of now, and never twice.
export async function checkCode(secret: string, code: string, seconds: number, lastStep = 0) {
  const now = Math.floor(seconds / 30);
  let found: number | null = null;
  for (const step of [now - 1, now, now + 1]) if (sameText(await codeAt(secret, step), code) && step > lastStep) found = step;
  return found;
}

async function sealKey(master: string, use: string) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(master), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new TextEncoder().encode("epixo"), info: new TextEncoder().encode(use) }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

// Encrypts with a key made from a secret that is not in the database. The first 12 bytes are the one-time number.
export async function seal(data: Uint8Array, master: string, use: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await sealKey(master, use), data as BufferSource));
  const out = new Uint8Array(12 + body.length);
  out.set(iv);
  out.set(body, 12);
  return out;
}

export async function unseal(data: Uint8Array, master: string, use: string) {
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(0, 12) }, await sealKey(master, use), data.slice(12)));
  } catch {
    return null;
  }
}

// Proof that this site wrote something down, such as "the owner passed two-factor here". Whoever changes the database cannot make one.
export async function mark(master: string, text: string) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(master), "HKDF", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new TextEncoder().encode("epixo"), info: new TextEncoder().encode("mark") }, base, { name: "HMAC", hash: "SHA-256", length: 256 }, false, ["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text))), x => x.toString(16).padStart(2, "0")).join("");
}

// The key for sealed data: its own secret when one is set, or else the GitHub sign-in secret. Neither is in the database.
export const masterKey = (e: { DATA_KEY?: string; GITHUB_CLIENT_SECRET?: string }) => e.DATA_KEY || e.GITHUB_CLIENT_SECRET || null;
