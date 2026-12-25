"use client";

import { useState } from "react";
import { Sheet } from "./sheet";
import { call } from "./team-list";
import type { Offer } from "@/lib/teams";

// Asks who should get the project. It stays where it is until they accept.
export function TransferSheet({ project, onClose, onSent }: { project: { id: string; name: string; post_id: string | null }; onClose: () => void; onSent: (handle: string) => void }) {
  const [handle, setHandle] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    setErr("");
    const r = await call(`/api/projects/${project.id}/transfer`, "POST", { handle });
    setBusy(false);
    if (r.ok) onSent(r.name ?? handle.replace(/^@/, ""));
    else setErr(r.error);
  };
  return (
    <Sheet title={`Transfer ${project.name}`} onClose={onClose} onSubmit={send}>
      <p className="mt-1.5 text-[15px] text-graphite">It becomes theirs once they accept, and leaves your projects.{project.post_id ? " Your published post stays on your profile." : ""}</p>
      <input className="field mt-5 w-full" value={handle} onChange={e => setHandle(e.target.value)} placeholder="@handle" aria-label="Their Epixo handle" maxLength={41} autoCapitalize="none" autoComplete="off" spellCheck={false} autoFocus required />
      {err && <p className="mt-3 text-[14px] text-danger" role="alert">{err}</p>}
      <button className="btn btn-primary mt-5 w-full" disabled={busy || handle.trim().replace(/^@/, "").length < 1}>{busy ? "Sending" : "Transfer"}</button>
    </Sheet>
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
