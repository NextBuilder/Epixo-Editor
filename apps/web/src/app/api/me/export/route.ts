import { everythingOf } from "@/lib/account";
import { guard } from "@/lib/server";

// Everything Epixo keeps about the signed-in maker, as one JSON file.
export async function GET(req: Request) {
  const g = await guard(req, { auth: true, rate: ["export", 5, 3600] });
  if (g.error) return g.error;
  const u = g.user!;
  return new Response(JSON.stringify(await everythingOf(u), null, 2), {
    headers: { "content-type": "application/json", "content-disposition": `attachment; filename="epixo-${u.handle}.json"`, "cache-control": "no-store" },
  });
}
