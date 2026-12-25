import { makeBackup } from "@/lib/backup";
import { adminGuard, audited, env, fail, json, limit } from "@/lib/server";

export async function POST(req: Request) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  if (!(await limit("backup", 6, 3600))) return fail("That is enough backups for this hour.", 429);
  try {
    const b = await makeBackup(await env(), g.user.handle);
    await audited(g.user, "Made a backup", b.id, `${b.rows} rows`, []);
    return json({ ok: true });
  } catch (e) {
    console.error("backup", e);
    return fail((e as Error).message.startsWith("Backups need") ? (e as Error).message : "The backup did not finish. Try again.", 500);
  }
}
