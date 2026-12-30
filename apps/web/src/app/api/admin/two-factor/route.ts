import { z } from "zod";
import { FRESH_FOR } from "@/lib/access";
import { recoveryHash, toBase64, twoFactorOf, verifyCode } from "@/lib/admin";
import { masterKey, newSecret, seal } from "@/lib/two-factor";
import { adminGuard, audited, batch, env, fail, json, newId, now, passed, run } from "@/lib/server";

const Body = z.discriminatedUnion("step", [
  z.object({ step: z.literal("start") }),
  z.object({ step: z.literal("confirm"), code: z.string().max(20) }),
  z.object({ step: z.literal("check"), code: z.string().max(40) }),
  z.object({ step: z.literal("codes") }),
]);
const SAYS = { wrong: "That code is not right. Wait for the next one and try again.", locked: "Too many tries. Wait an hour.", "no-key": "The key this site keeps in DATA_KEY has changed, so your codes cannot be read. Put the old key back, or set up two-factor again." };

async function recoveryCodes(userId: string) {
  const codes = Array.from({ length: 10 }, () => newId(12));
  return { codes: codes.map(c => c.match(/.{4}/g)!.join("-")), hashes: JSON.stringify(await Promise.all(codes.map(c => recoveryHash(userId, c)))) };
}

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  const codes = p.success && p.data.step === "codes";
  const g = await adminGuard(req, codes ? { fresh: true } : { unchecked: true });
  if (g.error) return g.error;
  if (!p.success) return fail("Enter the code and try again.");
  const u = g.user, row = await twoFactorOf(u.id);

  if (p.data.step === "start") {
    if (row?.confirmed_at) return fail("Two-factor is already on for your account.", 409);
    // A browser left signed in somewhere must not be able to set this up.
    if (now() - u.signed_in_at > FRESH_FOR) return json({ error: "Sign in again to set this up.", code: "sign-in" }, 401);
    const e = await env(), master = masterKey(e);
    if (!master) return fail("Two-factor needs a key on the server. Set DATA_KEY to at least 32 characters first.", 503);
    const secret = newSecret();
    await run("INSERT INTO two_factor (user_id, secret) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET secret = ?2, last_step = 0 WHERE confirmed_at IS NULL", u.id, toBase64(await seal(new TextEncoder().encode(secret), master, `two-factor ${u.id}`)));
    const label = `Epixo:${u.handle}`;
    return json({ secret, uri: `otpauth://totp/${encodeURIComponent(label)}?secret=${secret}&issuer=Epixo` });
  }
  if (p.data.step === "confirm") {
    if (!row || row.confirmed_at) return fail("Start again.", 409);
    if (now() - u.signed_in_at > FRESH_FOR * 2) return json({ error: "Sign in again to set this up.", code: "sign-in" }, 401);
    const r = await verifyCode(req, u, row, p.data.code, false);
    if (r !== "ok") return fail(SAYS[r], r === "locked" ? 429 : 400);
    const { codes, hashes } = await recoveryCodes(u.id);
    await audited(u, "Turned on two-factor", `@${u.handle}`, "", [["UPDATE two_factor SET confirmed_at = ?, codes = ? WHERE user_id = ?", now(), hashes, u.id], await passed(u), ["DELETE FROM sessions WHERE user_id = ? AND id != ?", u.id, u.session]]);
    return json({ ok: true, codes });
  }
  if (!row?.confirmed_at) return json({ error: "Open Admin and set up two-factor first.", code: "set-up" }, 409);
  if (p.data.step === "check") {
    const r = await verifyCode(req, u, row, p.data.code);
    if (r !== "ok") return fail(SAYS[r], r === "locked" ? 429 : 400);
    await batch([await passed(u)]);
    return json({ ok: true });
  }
  const { codes: fresh, hashes } = await recoveryCodes(u.id);
  await audited(u, "Made new recovery codes", `@${u.handle}`, "", [["UPDATE two_factor SET codes = ? WHERE user_id = ?", hashes, u.id]]);
  return json({ ok: true, codes: fresh });
}

// Removes two-factor from the owner's account, so it can be set up on another phone.
export async function DELETE(req: Request) {
  const g = await adminGuard(req, { fresh: true });
  if (g.error) return g.error;
  await audited(g.user, "Turned off two-factor", `@${g.user.handle}`, "To set it up again", [["DELETE FROM two_factor WHERE user_id = ?", g.user.id], ["UPDATE sessions SET checked_at = 0 WHERE user_id = ?", g.user.id]]);
  return json({ ok: true });
}
