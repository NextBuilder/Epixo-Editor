import { z } from "zod";
import { fail, first, guard, json, run } from "@/lib/server";
import { fullFor, withinStorage } from "@/lib/storage";
import { Handle, LIMITS } from "@/lib/teams";

type Ctx = { params: Promise<{ id: string }> };
const To = z.object({ handle: Handle });

// Offers a project to someone. It stays with its owner until they accept.
export async function POST(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["transfer", 20, 3600], daily: 60 });
  if (g.error) return g.error;
  const b = To.safeParse(await req.json().catch(() => null));
  if (!b.success) return fail("Type the person's Epixo handle, like @maker.");
  if (!(await first("SELECT 1 FROM projects WHERE id = ? AND owner_id = ?", id, g.user!.id))) return fail("Only the person who made this project can transfer it.", 403);
  const who = await first<{ id: string; handle: string; waiting: number }>("SELECT id, handle, (SELECT COUNT(*) FROM projects WHERE to_user = users.id) AS waiting FROM users WHERE handle = ?", b.data.handle);
  if (!who) return fail(`Nobody on Epixo is called @${b.data.handle}.`, 404);
  if (who.id === g.user!.id) return fail("This project is already yours.");
  if (who.waiting >= LIMITS.transfers) return fail(`@${who.handle} has too many projects waiting. Try again later.`, 403);
  await run("UPDATE projects SET to_user = ? WHERE id = ? AND owner_id = ?", who.id, id, g.user!.id);
  return json({ ok: true, name: who.handle });
}

// Accepts a project. It leaves its old owner and their team, and nothing remembers where it came from. A published post
// stays with the person who published it.
export async function PUT(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["share", 60, 60] });
  if (g.error) return g.error;
  const me = g.user!.id, mine = "SELECT id FROM projects WHERE id = ?1 AND to_user = ?2";
  if (!(await first(mine, id, me))) return fail("This project is no longer waiting for you.", 404);
  const count = await first<{ n: number }>("SELECT COUNT(*) AS n FROM projects WHERE owner_id = ?", me);
  if ((count?.n ?? 0) >= LIMITS.projects) return fail(`You have reached ${LIMITS.projects} saved projects. Delete some to accept more.`, 507);
  const done = await withinStorage(me, [
    [`UPDATE posts SET project_id = NULL WHERE project_id IN (${mine})`, id, me],
    [`UPDATE ai_connections SET project_id = NULL WHERE project_id IN (${mine})`, id, me],
    [`DELETE FROM versions WHERE project_id IN (${mine})`, id, me],
    ["UPDATE projects SET owner_id = ?2, to_user = NULL, team_id = NULL, folder = '', link = NULL, saved_by = NULL, updated_by = '', update_note = '', save_key = '', rev = rev + 1 WHERE id = ?1 AND to_user = ?2", id, me],
  ]);
  if (!done) return fullFor(true);
  if (!done[3].meta.changes) return fail("This project is no longer waiting for you.", 404);
  return json({ ok: true });
}

// Turns an offer down, or takes it back.
export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, rate: ["share", 60, 60] });
  if (g.error) return g.error;
  await run("UPDATE projects SET to_user = NULL WHERE id = ?1 AND (owner_id = ?2 OR to_user = ?2)", id, g.user!.id);
  return json({ ok: true });
}
