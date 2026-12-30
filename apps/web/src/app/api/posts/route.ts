import { z } from "zod";
import { communityPart, readFilters } from "@/lib/community";
import { currentUser, fail, json } from "@/lib/server";

const Ask = z.object({ q: z.string().max(200), brand: z.string().max(80), sort: z.string().max(20), tag: z.string().max(80), after: z.string().max(80) }).partial();

// The next part of the Community page.
export async function GET(req: Request) {
  const p = Ask.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!p.success) return fail("Not found", 404);
  const f = readFilters(p.data);
  return json(await communityPart(f, f.view === "following" ? (await currentUser())?.id : undefined));
}
