"use client";

import { useState } from "react";
import { ChevronRight, Plus } from "@/components/icons";
import { Empty } from "@/components/empty";
import { ICONS, MakerBadge } from "@/components/maker-badge";
import { BADGE_COLORS, BADGE_ICONS, type BadgeColor, type BadgeLook } from "@/lib/badges";
import { Field, Oops, Sheet, Sure, useAct } from "./kit";

type B = BadgeLook & { people: number };
const NEW: B = { id: "", name: "", icon: "star", color: "blue", note: "", people: 0 };

export function BadgeManager({ badges }: { badges: B[] }) {
  const [open, setOpen] = useState<B | null>(null);
  return (
    <>
      <div className="flex items-center justify-between gap-4"><h1 className="t-title">Badges</h1><button className="btn btn-primary btn-sm" onClick={() => setOpen(NEW)}><Plus size={15} weight="bold" />New badge</button></div>
      {badges.length ? (
        <ul className="inset-group mt-6">{badges.map(b => <li key={b.id}><button className="flex w-full items-center gap-4 px-4 py-3.5 text-left hover:bg-fill" onClick={() => setOpen(b)}><MakerBadge badge={b} /><span className="min-w-0 flex-1 truncate text-[14px] text-mist">{b.note}</span><span className="text-[14px] text-mist">{b.people ? `${b.people} ${b.people === 1 ? "maker" : "makers"}` : ""}</span><ChevronRight size={16} className="shrink-0 text-mist" /></button></li>)}</ul>
      ) : <div className="mt-6"><Empty title="Reward your makers" body="A badge shows on a maker's profile. Create one, then give it to someone in People." /></div>}
      {open && <BadgeSheet key={open.id} was={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function BadgeSheet({ was, onClose }: { was: B; onClose: () => void }) {
  const [b, setB] = useState(was), { busy, err, act } = useAct();
  const url = was.id ? `/api/admin/badges/${was.id}` : "/api/admin/badges";
  return (
    <Sheet title={was.id ? "Edit badge" : "New badge"} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); act(url, was.id ? "PATCH" : "POST", { name: b.name, icon: b.icon, color: b.color, note: b.note }, onClose); }}>
        <div className="stage grid h-28 place-items-center"><span className="scale-[1.35]"><MakerBadge badge={{ ...b, name: b.name || "Badge name" }} /></span></div>
        <div className="mt-6 grid gap-5">
          <Field label="Name"><input className="field" value={b.name} maxLength={30} autoFocus onChange={e => setB({ ...b, name: e.target.value })} /></Field>
          <fieldset>
            <legend className="mb-1.5 text-[14px] font-medium text-graphite">Icon</legend>
            <div className="grid grid-cols-7 gap-1.5">{BADGE_ICONS.map(k => { const I = ICONS[k]; return <button type="button" key={k} aria-pressed={b.icon === k} aria-label={k} onClick={() => setB({ ...b, icon: k })} className={`grid h-11 place-items-center rounded-xl transition-colors ${b.icon === k ? "bg-signal text-white" : "bg-fill hover:bg-fill-strong"}`}><I size={20} weight={b.icon === k ? "fill" : "regular"} /></button>; })}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-[14px] font-medium text-graphite">Colour</legend>
            <div className="flex gap-3">{(Object.keys(BADGE_COLORS) as BadgeColor[]).map(k => <button type="button" key={k} aria-pressed={b.color === k} aria-label={k} onClick={() => setB({ ...b, color: k })} className={`size-9 rounded-full ${b.color === k ? "ring-2 ring-signal ring-offset-3 ring-offset-paper" : ""}`} style={{ background: BADGE_COLORS[k] }} />)}</div>
          </fieldset>
          <Field label="What it is for"><input className="field" value={b.note} maxLength={120} onChange={e => setB({ ...b, note: e.target.value })} /></Field>
        </div>
        <Oops>{err}</Oops>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button className="btn btn-primary" disabled={busy || b.name.trim().length < 2}>{was.id ? "Save" : "Create badge"}</button>
          {was.id && <Sure label="Remove" sure={was.people ? `Remove from ${was.people}` : "Remove for good"} disabled={busy} onYes={() => act(url, "DELETE", undefined, onClose)} />}
        </div>
      </form>
    </Sheet>
  );
}
