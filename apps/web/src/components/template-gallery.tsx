"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "@/components/icons";
import { TemplateStill } from "./template-still";
import { Shape } from "./board-shape";
import { Named, boardTick } from "./tick";
import type { Board } from "@/lib/data";

type T = { key: string; name: string; desc: string };
type Row = Omit<Board, "pins" | "src">;

const screenOf = (b: Row) => ({ id: b.id, name: b.name, brand: b.brand, w: b.w, h: b.h, round: b.round });
const nameOf = (b: Row) => `${b.w} × ${b.h}${b.round ? " round" : ""}`;

// Every board, each showing a template drawn at its own size.
function AllBoards({ all, pick }: { all: Row[]; pick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/\s*[×x]\s*/g, "x"), found = new Map<string, Row[]>();
    for (const b of all) if (!s || `${b.brand} ${b.name} ${b.chip} ${b.w}x${b.h} ${b.size} ${b.panel} ${b.round ? "round" : ""}`.toLowerCase().includes(s)) found.set(b.brand, [...(found.get(b.brand) ?? []), b]);
    return [...found];
  }, [all, q]);
  return (
    <section aria-label="All boards">
      <label className="search mt-6 max-w-md">
        <Search size={16} />
        <input placeholder="Name or size, like 480x480" value={q} onChange={e => setQ(e.target.value)} aria-label="Search boards" />
      </label>
      <span className="sr-only" role="status">{groups.length ? "" : "No matches"}</span>
      {groups.map(([brand, list]) => (
        <section key={brand} className="pt-12">
          <h2 className="font-sans text-[21px] font-semibold tracking-[-0.022em]">{brand}</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {list.map(b => (
              <li key={b.id}>
                <button onClick={() => pick(b.id)} className="group block w-full text-left" aria-label={`Templates for ${b.brand} ${b.name}, ${nameOf(b)}`}>
                  <span className="press stage hover-device flex aspect-square items-center justify-center p-4">
                    <TemplateStill board={screenOf(b)} template={b.round ? "thermostat" : "home"} width={b.round ? "78%" : `${Math.round(Math.min(92, (b.w / b.h) * 84))}%`} />
                  </span>
                  <span className="mt-3 block px-1 text-[15px] font-medium leading-snug group-hover:text-signal"><Named kind={boardTick(b)}>{b.name}</Named></span>
                  <span className="mt-0.5 block px-1 text-[13px] tabular-nums text-mist">{nameOf(b)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!groups.length && (
        <div className="stage mt-10 px-6 py-16 text-center">
          <h2 className="text-[22px]">No matches</h2>
          <p className="mt-2 text-[15px] text-graphite">Try a size like 480x480, or use Custom size in the editor.</p>
        </div>
      )}
    </section>
  );
}

export function TemplateGallery({ templates, picks, all }: { templates: T[]; picks: string[]; all: Row[] }) {
  const [id, setId] = useState<string | null>(null);
  const b = all.find(x => x.id === id);

  // The chosen board is part of the address, so Back returns to all boards and a link opens the same view.
  useEffect(() => {
    const read = () => setId(new URLSearchParams(location.search).get("board"));
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  const pick = (next: string | null) => {
    if (next === (b?.id ?? null)) return;
    history.pushState(null, "", next ? `/templates?board=${next}` : "/templates");
    setId(next);
    if (scrollY > 260) scrollTo({ top: 0 });
  };

  const wide = !!b && b.w / b.h > 1.15;
  const portrait = !!b && b.h / b.w > 1.15;
  const quick = picks.map(p => all.find(x => x.id === p)!).filter(Boolean);
  return (
    <>
      <div className="-mx-5 mt-8 flex items-center gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Choose a board">
        <button onClick={() => pick(null)} aria-pressed={!b} data-on={!b} className="chip shrink-0">All boards</button>
        {quick.map(x => (
          <button key={x.id} onClick={() => pick(x.id)} aria-pressed={x.id === id} data-on={x.id === id} className="chip shrink-0 pl-2.5 [&[data-on=true]_span_span]:border-paper">
            <Shape w={x.w} h={x.h} round={x.round} size={16} />
            {x.size}{x.round ? " round" : ""}
          </button>
        ))}
      </div>
      {!b ? <AllBoards all={all} pick={pick} /> : (
        <section aria-label={`Templates for ${b.name}`}>
          <h2 className="mt-10 font-sans text-[21px] font-semibold tracking-[-0.022em]"><Named kind={boardTick(b)}>{b.brand} {b.name}</Named></h2>
          <p className="mt-1 text-[14px] tabular-nums text-mist">{nameOf(b)}</p>
          <div className={`mt-8 grid gap-x-8 gap-y-14 ${wide ? "sm:grid-cols-2" : portrait ? "grid-cols-2 gap-x-4 sm:gap-x-8 md:grid-cols-3 lg:grid-cols-4" : "grid-cols-2 gap-x-4 sm:gap-x-8 lg:grid-cols-3"}`}>
            {templates.map((t, ti) => (
              <article key={t.key + b.id} data-reveal style={{ "--i": ti % 3 } as React.CSSProperties}>
                <a href={`/editor?template=${t.key}&board=${b.id}`} className="press stage hover-device flex items-center justify-center p-5 sm:p-9" aria-label={`Use ${t.name} on ${b.name}`}>
                  <TemplateStill board={screenOf(b)} template={t.key} width={b.round ? "86%" : wide ? "100%" : portrait ? `${Math.round(Math.min(82, (b.w / b.h) * 118))}%` : "90%"} />
                </a>
                <div className="mt-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-1">
                  <div className="min-w-0 flex-1 basis-32">
                    <h3 className="font-sans text-[17px] font-semibold tracking-[-0.015em]">{t.name}</h3>
                    <p className="mt-0.5 text-[14px] leading-snug text-mist">{t.desc}</p>
                  </div>
                  <a href={`/editor?template=${t.key}&board=${b.id}`} className="btn btn-quiet btn-sm shrink-0">Use</a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
