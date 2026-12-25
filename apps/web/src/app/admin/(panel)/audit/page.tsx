import Link from "@/components/link";
import { Empty } from "@/components/empty";
import { SaveFile } from "@/components/admin/save-file";
import { Tabs } from "@/components/admin/tabs";
import { adminPage, listAudit } from "@/lib/admin";

const when = (t: number) => new Date(t * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

export default async function Audit({ searchParams }: { searchParams: Promise<{ q?: string; before?: string }> }) {
  await adminPage("owner");
  const sp = await searchParams, q = String(sp.q ?? "").trim().replace(/^@/, "").slice(0, 60), rows = await listAudit({ q, before: Math.floor(Number(sp.before)) || undefined }), list = rows.slice(0, 50);
  const next = new URLSearchParams({ ...(q ? { q } : {}), before: String(list.at(-1)?.id ?? 0) });
  return (
    <>
      <div className="flex items-center justify-between gap-4"><h1 className="t-title">Audit log</h1><SaveFile url="/api/admin/audit" label="Download" /></div>
      <Tabs base="/admin/audit" items={[]} show="" q={q} />
      {list.length ? (
        <ul className="inset-group mt-6">
          {list.map(r => (
            <li key={r.id} className="px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4"><p className="text-[15px]"><span className="font-medium">{r.action}</span>{r.target && <span className="text-graphite"> {r.target}</span>}</p><time className="text-[13px] tabular-nums text-mist" dateTime={new Date(r.at * 1000).toISOString()}>{when(r.at)} UTC</time></div>
              <p className="break-words text-[13px] text-mist">@{r.actor}{r.detail && `, ${r.detail}`}</p>
            </li>
          ))}
        </ul>
      ) : <div className="mt-6"><Empty title="Nothing here" body={q ? "Try another word." : "Every change made in this dashboard is written down here."} /></div>}
      {rows.length > 50 && <div className="mt-6 text-center"><Link href={`/admin/audit?${next}`} className="btn btn-quiet btn-sm">Older</Link></div>}
      <p className="group-note mt-2">Lines cannot be edited or deleted, by anyone, from Epixo.</p>
    </>
  );
}
