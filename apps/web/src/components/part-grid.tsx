"use client";

import { useEffect, useRef, useState } from "react";
import { Trash2 } from "@/components/icons";
import { openedProject, renderStill } from "@/lib/lvgl";
import type { PartRow } from "@/lib/teams";
import { call } from "./team-list";

function PartPicture({ p }: { p: PartRow }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let dead = false;
    (async () => {
      const part = await openedProject(await (await fetch(`/api/parts/${p.id}`, { cache: "no-store" })).json());
      if (part && !dead && cv.current) await renderStill(cv.current, part);
    })().catch(() => {});
    return () => { dead = true; };
  }, [p.id]);
  return <canvas ref={cv} width={p.w} height={p.h} className="max-h-full max-w-full rounded-lg object-contain" style={{ width: p.w, aspectRatio: `${p.w} / ${p.h}` }} aria-hidden />;
}

export function PartGrid({ initial }: { initial: PartRow[] }) {
  const [list, setList] = useState(initial);
  const [ask, setAsk] = useState("");
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-3">
      {list.map(p => (
        <div key={p.id}>
          <div className="stage flex aspect-[4/3] items-center justify-center overflow-hidden p-6 *:min-h-0 *:min-w-0"><PartPicture p={p} /></div>
          <div className="mt-3 flex items-start gap-2 px-1">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold tracking-[-0.01em]">{p.name}</p>
              <p className="truncate text-[13px] text-mist">{p.by}</p>
            </div>
            {p.can_delete ? ask === p.id
              ? <button className="btn btn-sm bg-danger text-white" onClick={async () => { if ((await call(`/api/parts/${p.id}`, "DELETE")).ok) setList(l => l.filter(x => x.id !== p.id)); }}>Delete</button>
              : <button className="btn-icon grid place-items-center" onClick={() => setAsk(p.id)} aria-label={`Delete ${p.name}`}><Trash2 size={16} /></button> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
