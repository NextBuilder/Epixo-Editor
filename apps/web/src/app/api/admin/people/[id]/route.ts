import { z } from "zod";
import { allows } from "@/lib/access";
import { deleteAccount } from "@/lib/account";
import { manageable } from "@/lib/admin";
import { RESERVED_HANDLES, cleanName } from "@/lib/profile";
import { adminGuard, all, audited, fail, first, json, now } from "@/lib/server";

const Patch = z.object({
  name: z.string().max(80).transform(cleanName).pipe(z.string().min(1).max(60)).optional(),
  handle: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,20}$/).optional(),
  headline: z.string().trim().max(90).optional(),
  bio: z.string().trim().max(500).optional(),
  location: z.string().trim().max(60).optional(),
  ai_credits: z.number().int().min(0).max(100_000).optional(),
  suspended: z.boolean().optional(),
  note: z.string().trim().max(200).optional(),
  verified: z.boolean().optional(),
  badges: z.array(z.string().max(20)).max(12).optional(),
}).strict();

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "any");
  if (g.error) return g.error;
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(p.error.issues[0]?.path[0] === "handle" ? "Handles use 3 to 20 lowercase letters, numbers, - or _." : "Something there is too long or missing. Check it and try again.");
  const d = p.data, profile = ["name", "handle", "headline", "bio", "location", "ai_credits", "suspended", "note"].some(k => k in d), marks = d.verified !== undefined || d.badges !== undefined;
  if ((profile && !allows(g.staff, "people")) || (marks && !allows(g.staff, "badges")) || (!profile && !marks)) return fail("Your role does not allow that.", 403);
  const t = await manageable(g.staff, (await ctx.params).id);
  if (!t) return fail("You cannot change this account.", 403);
  if (d.handle && d.handle !== t.handle) {
    if (RESERVED_HANDLES.has(d.handle)) return fail("That handle is reserved.");
    if (await first("SELECT 1 FROM users WHERE handle = ?", d.handle)) return fail("That handle is taken.");
  }
  const steps: [string, ...unknown[]][] = [], did: string[] = [];
  for (const k of ["name", "handle", "headline", "bio", "location", "ai_credits"] as const)
    if (d[k] !== undefined) {
      steps.push([`UPDATE users SET ${k} = ? WHERE id = ?`, d[k], t.id]);
      did.push(k === "ai_credits" ? `AI credits ${t.ai_credits} to ${d[k]}` : k === "handle" ? `handle to @${d[k]}` : k);
    }
  if (d.verified !== undefined) {
    steps.push(["UPDATE users SET verified = ? WHERE id = ?", d.verified ? 1 : 0, t.id]);
    did.push(d.verified ? "verified" : "no longer verified");
  }
  if (d.badges) {
    const known = await all<{ id: string; name: string }>("SELECT id, name FROM badges"), give = known.filter(b => d.badges!.includes(b.id));
    steps.push(["DELETE FROM user_badges WHERE user_id = ?", t.id], ...give.map((b): [string, ...unknown[]] => ["INSERT INTO user_badges (user_id, badge_id, created_at) VALUES (?, ?, ?)", t.id, b.id, now()]));
    did.push(give.length ? `badges: ${give.map(b => b.name).join(", ")}` : "no badges");
  }
  if (d.suspended !== undefined) {
    steps.push(["UPDATE users SET suspended_at = ?, suspend_note = ? WHERE id = ?", d.suspended ? now() : null, d.suspended ? (d.note ?? "") : "", t.id]);
    if (d.suspended) steps.push(["DELETE FROM sessions WHERE user_id = ?", t.id]);
  }
  const action = d.suspended === true ? "Suspended an account" : d.suspended === false ? "Restored an account" : marks && !profile ? "Changed badges" : "Edited an account";
  await audited(g.user, action, `@${t.handle}`, [...did, d.suspended ? d.note : ""].filter(Boolean).join(", "), steps);
  return json({ ok: true });
}

const Remove = z.object({ confirm: z.string().max(40) });

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  const t = await manageable(g.staff, (await ctx.params).id);
  if (!t) return fail("You cannot remove this account.", 403);
  const p = Remove.safeParse(await req.json().catch(() => null));
  if (!p.success || p.data.confirm.trim().toLowerCase().replace(/^@/, "") !== t.handle) return fail("Type the handle to confirm.");
  await audited(g.user, "Deleted an account", `@${t.handle}`, t.name, []);
  await deleteAccount(t);
  return json({ ok: true });
}
