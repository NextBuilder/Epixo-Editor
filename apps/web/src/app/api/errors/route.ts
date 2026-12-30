import { z } from "zod";
import { clientIp, fail, limit, run, sameOrigin, today } from "@/lib/server";

const Fault = z.object({ page: z.string().regex(/^[a-z-]{1,20}$/), kind: z.string().regex(/^[A-Z][A-Za-z]{2,40}$/), at: z.string().regex(/^[\w.-]{1,60}\.m?js:\d{1,7}(:\d{1,7})?$/) }).strict();
// Enough different faults to see what is wrong, and never so many that they fill the database.
const KINDS = 200;

// Counts faults in people's browsers by kind and place. Nothing says who had one.
export async function POST(req: Request) {
  if (!(await sameOrigin(req))) return fail("Cross-site request blocked", 403);
  const f = Fault.safeParse(await req.json().catch(() => null));
  if (!f.success) return fail("That report is not in the right form.");
  if (!(await limit(`errors:${clientIp(req)}`, 30, 3600))) return new Response(null, { status: 204 });
  const { page, kind, at } = f.data;
  await run(
    `INSERT INTO browser_errors (day, page, kind, place, n) SELECT ?1, ?2, ?3, ?4, 1
     WHERE (SELECT COUNT(*) FROM browser_errors WHERE day = ?1) < ${KINDS} OR EXISTS (SELECT 1 FROM browser_errors WHERE day = ?1 AND page = ?2 AND kind = ?3 AND place = ?4)
     ON CONFLICT (day, page, kind, place) DO UPDATE SET n = n + 1`,
    today(), page, kind, at,
  );
  return new Response(null, { status: 204 });
}
