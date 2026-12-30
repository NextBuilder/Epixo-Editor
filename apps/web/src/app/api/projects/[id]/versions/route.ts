import { z } from "zod";
import { all, fail, first, guard, json, newId, now } from "@/lib/server";
import { cleanName } from "@/lib/profile";
import { canEdit, projectAccess } from "@/lib/teams";
import { fullFor, withinStorage } from "@/lib/storage";
import { NAMED, type VersionRow } from "@/lib/versions";

type Ctx = { params: Promise<{ id: string }> };
const Named = z.object({ name: z.string().max(80).transform(cleanName).pipe(z.string().min(1).max(60)) });

// Earlier states of a project, newest first, for the people who may change it.
export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  if (!canEdit((await projectAccess(id, g.user!.id))?.role ?? null)) return fail("Project not found", 404);
  return json({ versions: await all<VersionRow>("SELECT v.id, v.at, v.name, v.screens, u.name AS by FROM versions v LEFT JOIN users u ON u.id = v.saved_by WHERE v.project_id = ? ORDER BY v.at DESC, v.id", id) });
}

// Keeps the project as it is saved now, under a name.
export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["version", 20, 60] });
  if (g.error) return g.error;
  const b = Named.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("Give this version a name of up to 60 letters.");
  const p = await projectAccess(id, g.user!.id);
  if (!p || !canEdit(p.role)) return fail("Project not found", 404);
  if (((await first<{ n: number }>("SELECT COUNT(*) AS n FROM versions WHERE project_id = ? AND name != ''", id))?.n ?? 0) >= NAMED) return fail(`A project can have ${NAMED} named versions. Delete one to add another.`, 403);
  if (!(await withinStorage(p.owner_id, [["INSERT INTO versions (id, project_id, at, saved_by, name, screens, size, json) SELECT ?2, id, ?3, ?4, ?5, screens, octet_length(json), json FROM projects WHERE id = ?1", id, newId(), now(), g.user!.id, b.data.name]]))) return fullFor(p.owner_id === g.user!.id);
  return json({ ok: true });
}
