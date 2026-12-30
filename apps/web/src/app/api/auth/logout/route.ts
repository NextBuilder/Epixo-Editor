import { currentUser, endSession, fail, json, run, sameOrigin } from "@/lib/server";

// POST /api/auth/logout signs out this browser. With ?all=1 it signs out every device, and with ?others=1 every
// device but this one.
export async function POST(req: Request) {
  if (!(await sameOrigin(req))) return fail("Cross-site request blocked", 403);
  const q = new URL(req.url).searchParams;
  if (q.get("others") === "1") {
    const u = await currentUser();
    if (!u) return fail("Please sign in", 401);
    await run("DELETE FROM sessions WHERE user_id = ? AND id != ?", u.id, u.session);
    return json({ ok: true });
  }
  if (q.get("all") === "1") {
    const u = await currentUser();
    if (u) await run("DELETE FROM sessions WHERE user_id = ?", u.id);
  }
  await endSession();
  return json({ ok: true });
}
