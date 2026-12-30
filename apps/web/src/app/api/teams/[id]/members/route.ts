import { z } from "zod";
import { fail, first, guard, json, now, run } from "@/lib/server";
import { notify } from "@/lib/notify";
import { Handle, LIMITS, RoleName, lastOwner, removeMember, teamRole } from "@/lib/teams";

type Ctx = { params: Promise<{ id: string }> };
const Person = z.object({ handle: Handle, role: RoleName });
const Leaving = z.object({ handle: Handle });

const memberOf = (team: string, handle: string) =>
  first<{ user_id: string; joined_at: number | null }>("SELECT m.user_id, m.joined_at FROM team_members m JOIN users u ON u.id = m.user_id WHERE m.team_id = ? AND u.handle = ?", team, handle);

// Invites someone by their Epixo handle. They see nothing until they accept.
export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, feature: "teams", rate: ["team-invite", 20, 3600], daily: 60 });
  if (g.error) return g.error;
  if ((await teamRole(id, g.user!.id)) !== "owner") return fail("Only an owner can invite people.", 403);
  const b = Person.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("Type the person's Epixo handle, like @maker.");
  const who = await first<{ id: string }>("SELECT id FROM users WHERE handle = ?", b.data.handle);
  if (!who) return fail(`Nobody on Epixo is called @${b.data.handle}.`, 404);
  const size = await first<{ n: number }>("SELECT COUNT(*) AS n FROM team_members WHERE team_id = ?", id);
  if ((size?.n ?? 0) >= LIMITS.members) return fail(`A team can have up to ${LIMITS.members} people.`, 403);
  const r = await run("INSERT OR IGNORE INTO team_members (team_id, user_id, role, invited_by, created_at) VALUES (?, ?, ?, ?, ?)", id, who.id, b.data.role, g.user!.id, now());
  if (!r.meta.changes) return fail(`@${b.data.handle} is already on the list.`);
  const team = await first<{ name: string }>("SELECT name FROM teams WHERE id = ?", id);
  await notify(who.id, g.user!.id, "team", null, team?.name ?? "");
  return json({ ok: true });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["team", 60, 60] });
  if (g.error) return g.error;
  if ((await teamRole(id, g.user!.id)) !== "owner") return fail("Only an owner can change roles.", 403);
  const b = Person.safeParse(await req.json().catch(() => null));
  const m = b.success ? await memberOf(id, b.data.handle) : null;
  if (!b.success || !m) return fail("That person is not in this team.", 404);
  if (b.data.role !== "owner" && (await lastOwner(id, m.user_id))) return fail("A team needs an owner. Make someone else an owner first.");
  await run("UPDATE team_members SET role = ? WHERE team_id = ? AND user_id = ?", b.data.role, id, m.user_id);
  return json({ ok: true });
}

// Removes someone, leaves the team, or turns down an invitation.
export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["team", 60, 60] });
  if (g.error) return g.error;
  const b = Leaving.safeParse(await req.json().catch(() => null));
  const m = b.success ? await memberOf(id, b.data.handle) : null;
  const self = m?.user_id === g.user!.id;
  if (!m || (!self && (await teamRole(id, g.user!.id)) !== "owner")) return fail("You cannot remove that person.", 403);
  if (m.joined_at === null) await run("DELETE FROM team_members WHERE team_id = ? AND user_id = ?", id, m.user_id);
  else {
    if (await lastOwner(id, m.user_id)) return fail("A team needs an owner. Make someone else an owner first, or delete the team.");
    if ((await removeMember(id, m.user_id)) === false) return fail(self
      ? "The team has no storage left to take over your shared projects. Stop sharing some of them, then leave."
      : "The team's owner has no storage left to take over this person's shared projects. Make some room first.", 507);
  }
  return json({ ok: true });
}
