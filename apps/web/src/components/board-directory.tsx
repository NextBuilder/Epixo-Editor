"use client";

import Link from "@/components/link";
import { DisplayFilter, NoDisplays, useDisplays, type Kind } from "./display-filter";
import { Shape } from "./board-shape";
import { Named, boardTick } from "./tick";
import { byBrand, pixels, type BoardRow } from "@/lib/search";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function BoardDirectory({ boards, kinds }: { boards: BoardRow[]; kinds: Kind[] }) {
  const of = useDisplays(boards, kinds);
  const sections = [
    { id: "ready", title: "Ready to use", brands: byBrand(of.shown.filter(b => b.ready)) },
    { id: "more", title: "More boards", brands: byBrand(of.shown.filter(b => !b.ready)) },
  ].filter(s => s.brands.length);

  return (
    <div className="mt-10 grid gap-10 lg:grid-cols-[200px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <nav className="sticky top-24 max-h-[calc(100dvh-8rem)] overflow-y-auto [scrollbar-width:none]" aria-label="Brands">
          {sections.map(s => (
            <div key={s.id} className="pb-6">
              <p className="px-3 pb-1.5 text-[13px] text-mist">{s.title}</p>
              {s.brands.map(m => <a key={m.brand} href={`#${s.id}-${slug(m.brand)}`} className="block rounded-lg px-3 py-1.5 text-[14px] text-graphite hover:bg-fill hover:text-ink">{m.brand}</a>)}
            </div>
          ))}
        </nav>
      </aside>
      <div>
        <DisplayFilter of={of} kinds={kinds} />

        {sections.map(s => (
          <section key={s.id} id={s.id} className="scroll-mt-20 pt-14" aria-labelledby={`${s.id}-title`}>
            <h2 id={`${s.id}-title`} className="t-title">{s.title}</h2>
            {s.brands.map(m => (
              <section key={m.brand} id={`${s.id}-${slug(m.brand)}`} className="scroll-mt-20 pt-8">
                <h3 className="font-sans text-[21px] font-semibold tracking-[-0.022em]">{m.brand}</h3>
                {m.kinds.map(([kind, list]) => (
                  <div key={kind} className="pt-5">
                    <h4 className="group-title font-sans font-normal tracking-normal text-mist">{kind}</h4>
                    <ul className="inset-group">
                      {list.map(b => (
                        <li key={b.id}>
                          <Link href={`/boards/${b.id}`} className="grid grid-cols-[28px_minmax(0,1fr)] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors duration-200 hover:bg-fill sm:grid-cols-[28px_minmax(0,1.6fr)_100px_minmax(0,1fr)]">
                            <Shape w={b.w} h={b.h} round={b.round} />
                            <span className="min-w-0">
                              <span className="block text-[15px] font-medium"><Named kind={boardTick(b)}>{b.name}</Named></span>
                              <span className="block truncate text-[13px] text-mist sm:hidden">{pixels(b)}, {b.size} {b.panel}</span>
                            </span>
                            <span className="hidden text-[14px] tabular-nums text-graphite sm:block">{pixels(b)}</span>
                            <span className="hidden truncate text-[14px] text-mist sm:block">{b.size} {b.panel === "E-paper" && b.colours ? b.colours : `${b.panel}${b.madeOf && `, ${b.madeOf}`}`}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
          </section>
        ))}
        {!sections.length && <NoDisplays />}
      </div>
    </div>
  );
}
