import Link from "@/components/link";
import { STORAGE, WARN_AT } from "@/lib/storage";

const MB = 1024 * 1024;
const size = (b: number) => (b < MB / 10 ? `${Math.ceil(b / 1024)} KB` : `${(b / MB).toFixed(b < 10 * MB ? 1 : 0)} MB`);
const percent = (used: number) => Math.min(100, Math.floor((used / STORAGE) * 100));

function Bar({ used }: { used: number }) {
  const part = percent(used);
  return (
    <div className="h-2 overflow-hidden rounded-full bg-fill-strong" role="meter" aria-label="Storage used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={part}>
      <div className={`h-full rounded-full ${part >= WARN_AT ? "bg-danger" : "bg-signal"}`} style={{ width: `${Math.max(part, 1)}%` }} />
    </div>
  );
}

export function StorageUse({ used, limit, projects, versions, library, published }: { used: number; limit: number; projects: number; versions: number; library: number; published: number }) {
  const rows: [string, number][] = [["Projects", projects], ["Earlier versions", versions], ["Library", library], ["Published projects", published]];
  return (
    <section id="storage" className="scroll-mt-24">
      <h3 className="group-title font-sans tracking-normal">Storage</h3>
      <div className="inset-group">
        <div className="space-y-3 px-4 py-4">
          <p className="flex items-baseline justify-between gap-4 text-[15px]"><span className="font-medium">{size(used)} used</span><span className="text-mist">{size(limit)}</span></p>
          <Bar used={used} />
        </div>
        {rows.filter(r => r[1] > 0).map(([label, n]) => <div key={label} className="flex min-h-[44px] items-center justify-between px-4 text-[15px]"><span>{label}</span><span className="tabular-nums text-mist">{size(n)}</span></div>)}
      </div>
      {percent(used) >= WARN_AT && <p className="group-note">Delete projects or published projects from <Link href="/dashboard" className="text-signal hover:underline">Your projects</Link>. Versions and library parts are deleted in the editor.</p>}
    </section>
  );
}

// Shown above someone's projects once little room is left.
export function StorageNote({ used }: { used: number }) {
  if (percent(used) < WARN_AT) return null;
  return (
    <section className="card mt-8 space-y-3 p-5" role="status">
      <p className="font-medium">{used >= STORAGE ? "Your account is full" : "Your account is almost full"}</p>
      <Bar used={used} />
      <p className="text-[14px] text-graphite">{size(used)} of {size(STORAGE)} used. {used >= STORAGE ? "New changes stay in your browser until you delete something." : "Delete projects you no longer need to make room."} <Link href="/settings#storage" className="text-signal hover:underline">See what takes up room</Link></p>
    </section>
  );
}
