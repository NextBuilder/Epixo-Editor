"use client";

import { useState, type ReactNode } from "react";

// A maker's projects, with a way to see one kind of display at a time once there are enough of them.
export function Work({ items }: { items: { id: string; kinds: string[]; card: ReactNode }[] }) {
  const [kind, setKind] = useState("");
  const kinds = [...new Set(items.flatMap(i => i.kinds))].map(k => [k, items.filter(i => i.kinds.includes(k)).length] as const).filter(([, n]) => n < items.length).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const shown = kind ? items.filter(i => i.kinds.includes(kind)) : items;
  return (
    <>
      {items.length > 9 && kinds.length > 1 && (
        <div className="-mx-5 mt-7 flex items-center gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0" role="group" aria-label="Type of display">
          {["", ...kinds].map(k => <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} data-on={kind === k} className="chip shrink-0">{k || "All"}</button>)}
        </div>
      )}
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map(i => <div key={i.id}>{i.card}</div>)}
      </div>
    </>
  );
}
