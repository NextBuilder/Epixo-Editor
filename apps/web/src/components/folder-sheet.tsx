"use client";

import { useState } from "react";
import { Folder, X } from "@/components/icons";
import { Sheet } from "./sheet";
import { call } from "./team-list";

// Puts a project in a folder. A folder exists as long as a project is in it.
export function FolderSheet({ project, folders, onClose, onMoved }: { project: { id: string; name: string; folder: string }; folders: string[]; onClose: () => void; onMoved: (folder: string) => void }) {
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const move = async (folder: string) => {
    setBusy(true);
    const r = await call(`/api/projects/${project.id}`, "PATCH", { folder });
    setBusy(false);
    if (r.ok) onMoved(r.folder ?? folder);
    else setErr(r.error);
  };
  const row = "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] hover:bg-fill disabled:opacity-50";
  return (
    <Sheet title={`Move ${project.name}`} onClose={onClose} onSubmit={() => name.trim() && move(name)}>
      <div className="mt-4 max-h-60 overflow-y-auto">
        {folders.filter(f => f !== project.folder).map(f => <button key={f} type="button" className={row} disabled={busy} onClick={() => move(f)}><Folder size={18} className="shrink-0 text-graphite" /><span className="truncate">{f}</span></button>)}
        {project.folder && <button type="button" className={row} disabled={busy} onClick={() => move("")}><X size={18} className="shrink-0 text-graphite" />Take out of {project.folder}</button>}
      </div>
      <div className="mt-4 flex gap-2.5">
        <input className="field min-w-0 flex-1" value={name} onChange={e => setName(e.target.value)} placeholder="New folder" aria-label="New folder" maxLength={40} autoComplete="off" autoFocus />
        <button className="btn btn-primary" disabled={busy || !name.trim()}>Move</button>
      </div>
      {err && <p className="mt-3 text-[14px] text-danger" role="alert">{err}</p>}
    </Sheet>
  );
}
