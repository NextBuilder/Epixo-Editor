import Link from "@/components/link";
import { Search } from "@/components/icons";

export function Tabs({ base, items, show, q }: { base: string; items: [key: string, label: string][]; show: string; q: string }) {
  const href = (s: string) => { const u = new URLSearchParams(); if (s) u.set("show", s); if (q) u.set("q", q); return u.size ? `${base}?${u}` : base; };
  return (
    <div className="mt-6 flex flex-col gap-3 xl:flex-row xl:items-center">
      {items.length > 0 && <nav className="seg max-w-full self-start overflow-x-auto [scrollbar-width:none]" aria-label="Show">{items.map(([k, l]) => <Link key={k} href={href(k)} data-on={show === k} aria-current={show === k ? "page" : undefined} className="shrink-0">{l}</Link>)}</nav>}
      <form action={base} role="search" className={`search ${items.length ? "xl:ml-auto xl:w-72" : "w-full max-w-md"}`}>
        <Search size={16} /><input name="q" defaultValue={q} placeholder="Search" aria-label="Search" />
        {show && <input type="hidden" name="show" value={show} />}
      </form>
    </div>
  );
}

export function Pager({ base, page, more, show, q }: { base: string; page: number; more: boolean; show: string; q: string }) {
  const href = (n: number) => { const u = new URLSearchParams(); if (show) u.set("show", show); if (q) u.set("q", q); if (n > 1) u.set("page", String(n)); return u.size ? `${base}?${u}` : base; };
  if (page === 1 && !more) return null;
  return <div className="mt-6 flex justify-center gap-2">{page > 1 && <Link href={href(page - 1)} className="btn btn-quiet btn-sm">Newer</Link>}{more && <Link href={href(page + 1)} className="btn btn-quiet btn-sm">Older</Link>}</div>;
}

export type Query = Promise<{ q?: string; show?: string; page?: string }>;
export async function readQuery(sp: Query, shows: [string, string][]) {
  const s = await sp;
  return { q: String(s.q ?? "").trim().replace(/^@/, "").slice(0, 60), show: shows.find(x => x[0] === s.show)?.[0] ?? "", page: Math.max(1, Math.min(1000, Math.floor(Number(s.page)) || 1)) };
}
