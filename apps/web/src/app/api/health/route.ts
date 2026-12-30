import newest from "@/data/newest-migration.json";
import { faults } from "@/lib/health";
import { first, now } from "@/lib/server";

export const dynamic = "force-dynamic";

// Says only whether the site is well. What is wrong goes to the log, because anyone can ask.
export async function GET() {
  const wrong = await faults(first, newest.name, now());
  if (wrong.length) console.error(`Health check: ${wrong.join(", ")}`);
  return new Response(wrong.length ? "not ok" : "ok", { status: wrong.length ? 503 : 200, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
