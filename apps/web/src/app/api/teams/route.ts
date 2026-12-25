import { batch, fail, first, guard, json, newId, now } from "@/lib/server";
import { LIMITS, TeamName, myTeams } from "@/lib/teams";

export async function GET(req: Request) {
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  return json({ teams: await myTeams(g.user!.id) });
}

export async function POST(req: Request) {
  const g = await guard(req, { auth: true, feature: "teams", rate: ["team-new", 10, 3600] });
  if (g.error) return g.error;
  const b = TeamName.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("Give the team a name of 2 to 40 characters.");
  const mine = await first<{ n: number }>("SELECT COUNT(*) AS n FROM team_members WHERE user_id = ? AND role = 'owner'", g.user!.id);
  if ((mine?.n ?? 0) >= LIMITS.teams) return fail(`You can own up to ${LIMITS.teams} teams.`, 403);
  const id = newId(14), t = now();
  await batch([
    ["INSERT INTO teams (id, name, created_at) VALUES (?, ?, ?)", id, b.data.name, t],
    ["INSERT INTO team_members (team_id, user_id, role, created_at, joined_at) VALUES (?, ?, 'owner', ?, ?)", id, g.user!.id, t, t],
  ]);
  return json({ ok: true, id });
}
