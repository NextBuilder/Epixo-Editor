import { dropBackup, readBackup } from "@/lib/backup";
import { adminGuard, audited, env, fail, first, json } from "@/lib/server";

type Ctx = { params: Promise<{ id: string }> };
const find = async (ctx: Ctx) => first<{ id: string; at: number; parts: number }>("SELECT id, at, parts FROM backups WHERE id = ?", (await ctx.params).id);

// One file of SQL that puts back anything missing.
export async function GET(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  const b = await find(ctx), e = await env();
  if (!b) return fail("Not found", 404);
  const start = await readBackup(e, b.id, 0);
  if (!start) return fail("This backup cannot be opened. The key it was locked with has changed.", 409);
  await audited(g.user, "Downloaded a backup", b.id, new Date(b.at * 1000).toISOString(), []);
  let n = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(out) {
      const part = n === 0 ? start : n < b.parts ? await readBackup(e, b.id, n) : null;
      n++;
      if (part) out.enqueue(part);
      else if (n <= b.parts) out.error(new Error("A part of this backup is missing"));
      else out.close();
    },
  });
  return new Response(body, { headers: { "content-type": "application/sql", "content-disposition": `attachment; filename="epixo-${new Date(b.at * 1000).toISOString().slice(0, 10)}.sql"`, "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  const b = await find(ctx);
  if (!b) return fail("Not found", 404);
  await audited(g.user, "Deleted a backup", b.id, new Date(b.at * 1000).toISOString(), []);
  await dropBackup(await env(), b);
  return json({ ok: true });
}
