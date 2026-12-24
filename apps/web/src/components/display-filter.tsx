"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "@/components/icons";
import { Tick } from "./tick";
import { boardMatches, type BoardRow } from "@/lib/search";

export type Kind = { id: string; name: string };

const TRAITS: [string, string, (b: BoardRow) => boolean][] = [
  ["ready", "Ready to use", b => b.ready],
  ["round", "Round", b => b.round],
  ["touch", "Touch", b => b.touch],
];
const INKS = ["Black and white", "3-colour", "4-colour", "E6 colour", "7-colour"];
const inkOf = (b: BoardRow) => (b.bare && b.group.endsWith(" e-paper") ? b.group.slice(0, -" e-paper".length) : "");

// The chosen kind is part of the address, so a link opens the same list.
export function useDisplays(all: BoardRow[], kinds: Kind[]) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [ink, setInk] = useState("");
  const [traits, setTraits] = useState<string[]>([]);

  useEffect(() => {
    const read = () => {
      const type = new URLSearchParams(location.search).get("type") ?? "";
      setKind(kinds.some(k => k.id === type) ? type : "");
    };
    read();
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, [kinds]);

  const pick = (next: string) => {
    setKind(next);
    setInk("");
    history.replaceState(null, "", next ? `${location.pathname}?type=${next}` : location.pathname);
  };
  const toggle = (id: string) => setTraits(t => (t.includes(id) ? t.filter(x => x !== id) : [...t, id]));

  const inks = useMemo(() => (kind === "epaper" ? [...new Set(all.map(inkOf))].filter(Boolean).sort((a, b) => INKS.indexOf(a) - INKS.indexOf(b)) : []), [all, kind]);
  const shown = useMemo(
    () => all.filter(b => (!kind || b.kinds.includes(kind)) && (!ink || inkOf(b) === ink) && TRAITS.every(([id, , ok]) => !traits.includes(id) || ok(b)) && boardMatches(b, q)),
    [all, kind, ink, traits, q],
  );
  return { q, setQ, kind, pick, ink, setInk, inks, traits, toggle, shown, narrowed: !!(q || kind || traits.length) };
}

export function DisplayFilter({ of, kinds }: { of: ReturnType<typeof useDisplays>; kinds: Kind[] }) {
  return (
    <>
      <label className="search max-w-xl">
        <Search size={16} />
        <input placeholder="Name, driver or size, like 800x480" value={of.q} onChange={e => of.setQ(e.target.value)} aria-label="Search displays" />
      </label>
      <div className="-mx-5 mt-4 flex items-center gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Type of display">
        {[{ id: "", name: "All" }, ...kinds].map(k => (
          <button key={k.id} onClick={() => of.pick(k.id)} aria-pressed={of.kind === k.id} data-on={of.kind === k.id} className="chip shrink-0">{k.name}</button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 px-1 text-[14px]" role="group" aria-label="Show only">
        {of.inks.map(k => (
          <button key={k} onClick={() => of.setInk(of.ink === k ? "" : k)} aria-pressed={of.ink === k} className="toggle">{k}</button>
        ))}
        {TRAITS.map(([id, label]) => (
          <button key={id} onClick={() => of.toggle(id)} aria-pressed={of.traits.includes(id)} className="toggle">{label}{id === "ready" && <Tick kind="ready" />}</button>
        ))}
      </div>
      <span className="sr-only" role="status">{of.shown.length ? "" : "No matches"}</span>
    </>
  );
}

export function NoDisplays() {
  return (
    <div className="stage mt-10 px-6 py-16 text-center">
      <h2 className="text-[22px]">No matches</h2>
      <p className="mt-2 text-[15px] text-graphite">Try a size like 480x480, or use Custom size in the editor.</p>
    </div>
  );
}
