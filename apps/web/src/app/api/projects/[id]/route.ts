import { z } from "zod";
import { fail, first, guard, json, now, run } from "@/lib/server";
import { cleanName } from "@/lib/profile";
import { readProject } from "@/lib/project";
import { fullFor, nearly, withinStorage } from "@/lib/storage";
import { keepBefore, makeRoom } from "@/lib/versions";
import { LIMITS, canEdit, projectAccess, teamRole } from "@/lib/teams";

type Ctx = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[a-z0-9]{6,40}$/i.test(id);

export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  const access = await projectAccess(id, g.user!.id);
  const row = access?.role ? await first<{ json: string; rev: number }>("SELECT json, rev FROM projects WHERE id = ?", id) : null;
  if (!row) return fail("Project not found", 404);
  return new Response(row.json, { headers: { "content-type": "application/json", "cache-control": "no-store", "x-rev": String(row.rev), "x-can-edit": canEdit(access!.role) ? "1" : "0" } });
}

// Saves a project. The x-rev header names the version the change was made on, 0 for a new project: if someone has saved
// since, nothing is overwritten and the answer is 409, so the editor can show both.
export async function PUT(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  if (!validId(id)) return fail("Bad project id");
  const g = await guard(req, { auth: true, rate: ["save", 120, 60] });
  if (g.error) return g.error;
  const text = await req.text();
  const meta = readProject(text);
  if (!meta) return fail("That is not a valid Epixo project, or it is larger than 1.5 MB.");
  const u = g.user!, t = now(), known = Number(req.headers.get("x-rev") ?? "0") || 0;
  const [key, last] = ["x-save-key", "x-last-key"].map(h => (req.headers.get(h) ?? "").slice(0, 40));
  const p = await projectAccess(id, u.id);
  if (!p) {
    const count = await first<{ n: number }>("SELECT COUNT(*) AS n FROM projects WHERE owner_id = ?", u.id);
    if ((count?.n ?? 0) >= LIMITS.projects) return fail(`You have reached ${LIMITS.projects} saved projects. Delete some to save more.`, 507);
    const done = await withinStorage(u.id, [["INSERT INTO projects (id, owner_id, name, board_id, board_label, w, h, screens, json, created_at, updated_at, saved_by, save_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", id, u.id, meta.name, meta.boardId, meta.boardLabel, meta.w, meta.h, meta.screens, text, t, t, u.id, key]]);
    return done ? json({ ok: true, updated_at: t, rev: 1, ...nearly(done) }) : fullFor(true);
  }
  if (!p.role) return fail("This project belongs to someone else.", 403);
  if (!canEdit(p.role)) return fail("You can view this project, but not change it.", 403);
  const steps = await withinStorage(p.owner_id, [
    keepBefore(id, known, t, Buffer.byteLength(text), req.headers.get("x-keep") === "1"),
    ["UPDATE projects SET name = ?, board_id = ?, board_label = ?, w = ?, h = ?, screens = ?, json = ?, updated_at = ?, updated_by = '', update_note = '', saved_by = ?, save_key = ?, rev = rev + 1 WHERE id = ? AND (rev = ? OR (save_key != '' AND save_key = ?)) RETURNING rev", meta.name, meta.boardId, meta.boardLabel, meta.w, meta.h, meta.screens, text, t, u.id, key, id, known, last],
    makeRoom(id),
  ]);
  if (!steps) return fullFor(p.owner_id === u.id);
  const saved = steps[1].results[0] as { rev: number } | undefined;
  if (!saved) return fail("This project was changed somewhere else.", 409);
  return json({ ok: true, updated_at: t, rev: saved.rev, ...(p.owner_id === u.id && nearly(steps)) });
}

const Folder = z.string().max(80).transform(cleanName).pipe(z.string().max(40));
const Change = z.union([z.object({ folder: Folder }).strict(), z.object({ team: z.string().max(40).nullable() }).strict()]);

// Moves a project to a folder, shares it with a team, or stops sharing it.
export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["share", 60, 60] });
  if (g.error) return g.error;
  const b = Change.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("Choose a team, or a folder name of up to 40 letters.");
  const u = g.user!, p = await projectAccess(id, u.id);
  if (!p?.role) return fail("Project not found", 404);
  const mine = p.owner_id === u.id;
  if ("folder" in b.data) {
    if (!mine) return fail("Only the person who made this project can move it to a folder.", 403);
    await run("UPDATE projects SET folder = ? WHERE id = ?", b.data.folder, id);
    return json({ ok: true, folder: b.data.folder });
  }
  if (b.data.team === null) {
    if (!mine && p.role !== "owner") return fail("Only the person who made it, or a team owner, can stop sharing it.", 403);
  } else {
    if (!mine) return fail("Only the person who made this project can share it.", 403);
    if (!canEdit(await teamRole(b.data.team, u.id))) return fail("You can only view this team's projects.", 403);
  }
  await run("UPDATE projects SET team_id = ? WHERE id = ?", b.data.team, id);
  return json({ ok: true });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  const r = await run("DELETE FROM projects WHERE id = ? AND owner_id = ?", id, g.user!.id);
  return r.meta.changes ? json({ ok: true }) : fail("Only the person who made this project can delete it.", 403);
}
