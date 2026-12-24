import { z } from "zod";
import { fail, guard, json, limit, now, run } from "@/lib/server";

export async function POST(req: Request) {
  const g = await guard(req, { rate: ["waitlist", 5, 600] });
  if (g.error) return g.error;
  const p = z.object({ website: z.string().max(200).default(""), email: z.string().trim().toLowerCase().email().max(200) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return fail("Enter a valid email address.");
  // People never see the website box. Bots fill it in, and are told it worked.
  if (p.data.website) return json({ ok: true });
  // However many addresses a bot network uses, it cannot fill the list.
  if (!(await limit("waitlist:site", 2000, 86400))) return fail("The list is busy today. Try again tomorrow.", 429);
  await run("INSERT INTO waitlist (email, created_at) VALUES (?, ?) ON CONFLICT(email) DO NOTHING", p.data.email, now());
  return json({ ok: true });
}
