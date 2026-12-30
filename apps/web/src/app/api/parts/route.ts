import { z } from "zod";
import core from "@/data/epixo-core.cjs";
import { fail, first, guard, json, newId, now } from "@/lib/server";
import { fullFor, withinStorage } from "@/lib/storage";
import { LIMITS, canEdit, listParts, teamRole } from "@/lib/teams";

const New = z.object({ name: z.string().trim().min(1).max(60), team: z.string().max(40).nullable().default(null), part: z.string().max(core.PART_LIMIT) });

export async function GET(req: Request) {
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  return json({ parts: await listParts(g.user!.id) });
}

export async function POST(req: Request) {
  const g = await guard(req, { auth: true, rate: ["part", 60, 60] });
  if (g.error) return g.error;
  const b = New.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("That is too big for the library. Use smaller pictures or fewer widgets.");
  const u = g.user!, { name, team, part } = b.data;
  if (team && !canEdit(await teamRole(team, u.id))) return fail("You can only view this team's library.", 403);
  // Teammates open what is saved here, so only a cleaned copy is kept.
  let clean;
  try { clean = core.cleanProject(JSON.parse(part)); } catch {}
  if (!clean || clean.screens.length !== 1 || !clean.screens[0].widgets.length) return fail("Those widgets could not be read.");
  clean.name = name;
  const count = await first<{ n: number }>(team ? "SELECT COUNT(*) AS n FROM parts WHERE team_id = ?" : "SELECT COUNT(*) AS n FROM parts WHERE owner_id = ? AND team_id IS NULL", team ?? u.id);
  if ((count?.n ?? 0) >= LIMITS.parts) return fail(`A library holds up to ${LIMITS.parts} parts. Delete some to add more.`, 507);
  const id = newId(14);
  if (!(await withinStorage(u.id, [["INSERT INTO parts (id, owner_id, team_id, name, w, h, json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", id, u.id, team, name, clean.board.w, clean.board.h, JSON.stringify(clean), now()]]))) return fullFor(true);
  return json({ ok: true, id });
}
