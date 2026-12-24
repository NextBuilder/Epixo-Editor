import { fail, first, guard, json } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };

// A cheap check the editor polls, so changes made by a teammate or a connected AI show up while the project is open.
export async function GET(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  const row = await first<{ rev: number; updated_by: string; update_note: string; shared: number; saver: string | null; linked: number }>(
    `SELECT p.rev, p.updated_by, p.update_note, p.team_id IS NOT NULL AS shared, (SELECT name FROM users WHERE id = p.saved_by AND id != ?2) AS saver, EXISTS (SELECT 1 FROM ai_connections WHERE user_id = ?2) AS linked
     FROM projects p LEFT JOIN team_members m ON m.team_id = p.team_id AND m.user_id = ?2 AND m.joined_at IS NOT NULL WHERE p.id = ?1 AND (p.owner_id = ?2 OR m.role IS NOT NULL)`,
    id, g.user!.id,
  );
  if (!row) return fail("Project not found", 404);
  return json(row);
}
