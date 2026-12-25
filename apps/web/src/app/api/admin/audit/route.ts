import { listAudit } from "@/lib/admin";
import { adminGuard, audited } from "@/lib/server";

// A cell that starts like a formula would run in a spreadsheet, so it gets a mark in front.
const cell = (v: unknown) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`;

export async function GET(req: Request) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  await audited(g.user, "Downloaded the audit log", "", "", []);
  const rows = await listAudit({ limit: 20_000 });
  const csv = [["When", "Who", "Action", "What", "Details"], ...rows.map(r => [new Date(r.at * 1000).toISOString(), "@" + r.actor, r.action, r.target, r.detail])].map(r => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="epixo-audit-log.csv"', "cache-control": "no-store" } });
}
