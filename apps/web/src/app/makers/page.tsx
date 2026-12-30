import type { Metadata } from "next";
import Link from "@/components/link";
import { Search, Users, X } from "@/components/icons";
import { Named } from "@/components/tick";
import { Avatar } from "@/components/avatar";
import { Empty } from "@/components/empty";
import { cleanWords, tooShort } from "@/lib/words";
import { HIRE_TYPES } from "@/lib/profile";
import { listMakers, makerCovers } from "@/lib/makers";
import { thumbOf } from "@/lib/pictures-of";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Makers",
  description: "Find and hire makers who design LVGL screens for every kind of display. Every profile is backed by real, published projects.",
};

type SP = Promise<{ q?: string; skill?: string; type?: string; hire?: string }>;

export default async function Makers({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = cleanWords(sp.q?.slice(0, 60));
  const skill = sp.skill?.slice(0, 30);
  const type = (HIRE_TYPES as readonly string[]).includes(sp.type ?? "") ? sp.type : undefined;
  const hireOnly = sp.hire === "1";
  const makers = await listMakers({ q, skill, type, hireOnly });
  const covers = await makerCovers(makers.map(m => m.id));
  const href = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const m = { q: q || undefined, skill, type, hire: hireOnly ? "1" : undefined, ...o };
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/makers?${s}` : "/makers";
  };

  return (
    <div className="wrap pt-12 sm:pt-16">
      <h1 className="t-display">Makers</h1>
      <p className="t-lead mt-3 max-w-xl">People who build real screens, with work you can open.</p>

      <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
        <nav className="seg self-start" aria-label="Show">
          <Link href={href({ hire: undefined, type: undefined })} data-on={!hireOnly}>Everyone</Link>
          <Link href={href({ hire: "1" })} data-on={hireOnly}>Available for work</Link>
        </nav>
        <form action="/makers" className="search md:ml-auto md:w-80" role="search">
          <Search size={16} />
          <input name="q" defaultValue={q} placeholder="Name, skill or city" aria-label="Search makers" />
          {hireOnly && <input type="hidden" name="hire" value="1" />}
        </form>
      </div>
      {(hireOnly || skill) && (
        <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Kind of work">
          {hireOnly && <Link href={href({ type: undefined })} className="chip" data-on={!type}>Any work</Link>}
          {hireOnly && HIRE_TYPES.map(t => <Link key={t} href={href({ type: t })} className="chip" data-on={type === t}>{t}</Link>)}
          {skill && <Link href={href({ skill: undefined })} className="chip" data-on>{skill}<X size={13} weight="bold" /></Link>}
        </div>
      )}

      {makers.length ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {makers.map((m, mi) => {
            const cv = covers[m.id] ?? [];
            return (
              <Link key={m.id} href={`/u/${m.handle}`} data-reveal style={{ "--i": mi % 3 } as React.CSSProperties} className="card card-hover group flex flex-col overflow-hidden">
                <div className={`grid h-[132px] gap-1 p-1 ${["grid-cols-1", "grid-cols-1", "grid-cols-2", "grid-cols-3"][Math.min(3, cv.length)]}`}>
                  {Array.from({ length: Math.max(1, Math.min(3, cv.length)) }, (_, i) => i).map((i, _x, all) => {
                    const c = cv[i];
                    const img = c ? thumbOf(c) : null;
                    return (
                      <div key={i} className={`flex items-center justify-center overflow-hidden bg-stage ${i === 0 ? "rounded-l-[18px]" : ""} ${i === all.length - 1 ? "rounded-r-[18px]" : ""}`}>
                        {img && (c!.round
                          ? <img src={img} alt="" className="size-[84px] rounded-full object-cover ring-[4px] ring-bezel transition-transform duration-700 group-hover:scale-105" loading="lazy" />
                          : <img src={img} alt="" className="max-h-[86%] max-w-[86%] rounded-[3px] object-contain ring-[3px] ring-bezel transition-transform duration-700 group-hover:scale-105" loading="lazy" />)}
                      </div>
                    );
                  })}
                </div>
                <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
                  <div className="flex items-center gap-3">
                    <Avatar src={m.avatar} name={m.name} size={44} />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-sans text-[17px] font-semibold tracking-[-0.015em] group-hover:text-signal"><Named kind={m.badge}>{m.name}</Named></h2>
                      <p className="truncate text-[13px] text-mist">{m.location || `@${m.handle}`}</p>
                    </div>
                    {m.hire_open && <span className="tag tag-live">Available</span>}
                  </div>
                  {(m.headline || m.bio) && <p className="mt-3 line-clamp-2 text-[15px] text-graphite">{m.headline || m.bio}</p>}
                  {m.skills.length > 0 && (
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                      {m.skills.slice(0, 3).map(s => <span key={s} className="tag">{s}</span>)}
                      {m.skills.length > 3 && <span className="tag">+{m.skills.length - 3}</span>}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-10">
          <Empty icon={<Users size={26} />} title={tooShort(q) ? "Type a little more" : "No one matches yet"} body={tooShort(q) ? "A search needs at least 2 letters." : "Try a broader search. If you build screens, turn on Available for work to appear here."} action={hireOnly ? ["/makers", "Show everyone"] : ["/settings#hire", "List yourself"]} />
        </div>
      )}
    </div>
  );
}
