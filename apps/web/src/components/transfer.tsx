"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "@/components/icons";
import { call } from "./team-list";
import type { Offer } from "@/lib/teams";

// Asks who should get the project. It stays where it is until they accept.
export function TransferSheet({ project, onClose, onSent }: { project: { id: string; name: string; post_id: string | null }; onClose: () => void; onSent: (handle: string) => void }) {
  const [handle, setHandle] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const all = [...box.current!.querySelectorAll<HTMLElement>("button:not(:disabled), input")], first = all[0], last = all[all.length - 1];
      if (e.shiftKey ? document.activeElement === first : document.activeElement === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    addEventListener("keydown", keys);
    return () => { removeEventListener("keydown", keys); was?.focus(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="scrim-in fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={e => e.target === e.currentTarget && onClose()} role="dialog" aria-modal aria-labelledby="transfer-title">
      <form ref={box} className="sheet-in w-full max-w-[440px] rounded-t-[28px] bg-raised p-6 pb-8 shadow-[var(--shadow-float)] sm:rounded-[28px] sm:p-7" onSubmit={async e => {
        e.preventDefault();
        setBusy(true);
        setErr("");
        const r = await call(`/api/projects/${project.id}/transfer`, "POST", { handle });
        setBusy(false);
        if (r.ok) onSent(r.name ?? handle.replace(/^@/, ""));
        else setErr(r.error);
      }}>
        <div className="flex items-start justify-between gap-4">
          <h2 id="transfer-title" className="t-name min-w-0 truncate">Transfer {project.name}</h2>
          <button type="button" className="btn-icon -mr-2 -mt-1 grid shrink-0 place-items-center" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <p className="mt-1.5 text-[15px] text-graphite">It becomes theirs once they accept, and leaves your projects.{project.post_id ? " Your published post stays on your profile." : ""}</p>
        <input className="field mt-5 w-full" value={handle} onChange={e => setHandle(e.target.value)} placeholder="@handle" aria-label="Their Epixo handle" maxLength={41} autoCapitalize="none" autoComplete="off" spellCheck={false} autoFocus required />
        {err && <p className="mt-3 text-[14px] text-danger" role="alert">{err}</p>}
        <button className="btn btn-primary mt-5 w-full" disabled={busy || handle.trim().replace(/^@/, "").length < 1}>{busy ? "Sending" : "Transfer"}</button>
      </form>
    </div>
  );
}

// Projects someone wants to hand over. They come first, and disappear once answered.
export function Offers({ initial }: { initial: Offer[] }) {
  const [list, setList] = useState(initial);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const answer = async (o: Offer, yes: boolean) => {
    setBusy(o.id);
    setErr("");
    const r = await call(`/api/projects/${o.id}/transfer`, yes ? "PUT" : "DELETE");
    if (r.ok && yes) return location.reload();
    setBusy("");
    if (r.ok) setList(l => l.filter(x => x.id !== o.id));
    else setErr(r.error);
  };
  if (!list.length) return null;
  return (
    <section className="mb-10" aria-label="Waiting for you">
      {err && <p className="mb-4 text-[15px] text-danger" role="alert">{err}</p>}
      {list.map(o => (
        <div key={o.id} className="card mb-3 flex flex-wrap items-center gap-x-6 gap-y-4 p-5">
          <div className="min-w-0 flex-1 basis-56">
            <p className="truncate font-semibold">{o.name}</p>
            <p className="truncate text-[14px] text-mist">From @{o.handle} · {o.board_label || `${o.w} × ${o.h}`}</p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-quiet btn-sm" disabled={!!busy} onClick={() => answer(o, false)}>Decline</button>
            <button className="btn btn-primary btn-sm" disabled={!!busy} onClick={() => answer(o, true)}>Accept</button>
          </div>
        </div>
      ))}
    </section>
  );
}
