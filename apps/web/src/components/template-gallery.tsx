"use client";

import { useEffect, useState } from "react";
import { ChevronLeft } from "@/components/icons";
import { DisplayFilter, NoDisplays, useDisplays, type Kind } from "./display-filter";
import { TemplateStill } from "./template-still";
import { Named, boardTick } from "./tick";
import { byBrand, pixels, type BoardRow as Row } from "@/lib/search";

type T = { key: string; name: string; desc: string };

const screenOf = (b: Row) => ({ id: b.id, name: b.name, brand: b.brand, w: b.w, h: b.h, round: b.round, panel: b.panel, look: b.look, colours: b.colours, tint: b.tint });
const nameOf = (b: Row) => `${pixels(b)}${b.round ? " round" : ""}`;

const FEW = 8;

// Neighbours show different templates, each one that suits the shape of the display.
const ROUND = ["charger", "thermostat", "ride", "clock", "coffee", "ev", "air", "fitness"];
const WIDE = ["home", "charger", "weather", "ride", "energy", "ev", "music", "coffee"];
const TALL = ["charger", "home", "weather", "music", "ev", "fitness", "air"];
const PICKS = new Map<Row[], Map<string, string>>();
function picksFor(all: Row[]) {
  let m = PICKS.get(all);
  if (!m) {
    const seen = new Map<string[], number>();
    PICKS.set(all, m = new Map(byBrand(all).flatMap(g => g.kinds.flatMap(([, list]) => list)).map(b => {
      const from = b.round ? ROUND : b.w >= b.h ? WIDE : TALL, n = seen.get(from) ?? 0;
      seen.set(from, n + 1);
      return [b.id, from[n % from.length]];
    })));
  }
  return m;
}

// Every display, each showing a template drawn at its own size and in the colours it can show.
function AllDisplays({ all, kinds, pick }: { all: Row[]; kinds: Kind[]; pick: (id: string) => void }) {
  const of = useDisplays(all, kinds);
  const [open, setOpen] = useState<string[]>([]);
  const groups = byBrand(of.shown), picks = picksFor(all);
  return (
    <section aria-label="All displays" className="mt-8">
      <DisplayFilter of={of} kinds={kinds} />
      {groups.flatMap(({ brand, kinds }) => kinds.map(([kind, list], i) => {
        const key = `${brand}, ${kind}`, all = of.narrowed || open.includes(key) || list.length <= FEW + 1;
        return (
          <section key={key} className={i ? "pt-12" : "pt-14"} aria-label={key}>
            {!i && <h2 className="pb-1 font-sans text-[24px] font-semibold tracking-[-0.022em]">{brand}</h2>}
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-sans text-[17px] font-medium text-graphite">{kind}</h3>
              {!all && <button onClick={() => setOpen(o => [...o, key])} className="shrink-0 text-[15px] text-signal hover:underline" aria-label={`Show all ${key}`}>Show all</button>}
            </div>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
              {(all ? list : list.slice(0, FEW)).map(b => (
                <li key={b.id}>
                  <button onClick={() => pick(b.id)} className="group block w-full text-left" aria-label={`Templates for ${b.brand} ${b.name}, ${nameOf(b)}`}>
                    <span className="press stage hover-device flex aspect-square items-center justify-center p-4">
                      <TemplateStill board={screenOf(b)} template={picks.get(b.id) ?? "home"} width={b.round ? "78%" : `${Math.round(Math.min(92, (b.w / b.h) * 84))}%`} />
                    </span>
                    <span className="mt-3 block px-1 text-[15px] font-medium leading-snug group-hover:text-signal"><Named kind={boardTick(b)}>{b.name}</Named></span>
                    <span className="mt-0.5 block px-1 text-[13px] tabular-nums text-mist">{nameOf(b)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      }))}
      {!groups.length && <NoDisplays />}
    </section>
  );
}

export function TemplateGallery({ templates, kinds, all }: { templates: T[]; kinds: Kind[]; all: Row[] }) {
  const [id, setId] = useState<string | null>(null);
  const b = all.find(x => x.id === id);

  // The chosen display is part of the address, so Back returns to all of them and a link opens the same view.
  useEffect(() => {
    const read = () => setId(new URLSearchParams(location.search).get("board"));
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  const pick = (next: string | null) => {
    if (next === (b?.id ?? null)) return;
    history.pushState({ epixo: true }, "", next ? `/templates?board=${next}` : "/templates");
    setId(next);
    if (scrollY > 260) scrollTo({ top: 0 });
  };

  const wide = !!b && b.w / b.h > 1.15;
  const portrait = !!b && b.h / b.w > 1.15;
  return (
    <>
      {!b ? <AllDisplays all={all} kinds={kinds} pick={pick} /> : (
        <section aria-label={`Templates for ${b.name}`}>
          <button onClick={() => (history.state?.epixo ? history.back() : pick(null))} className="mt-8 inline-flex items-center gap-0.5 text-[15px] text-signal hover:underline"><ChevronLeft size={18} />All displays</button>
          <h2 className="mt-4 font-sans text-[21px] font-semibold tracking-[-0.022em]"><Named kind={boardTick(b)}>{b.brand} {b.name}</Named></h2>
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
