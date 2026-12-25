"use client";

import { useState } from "react";
import { Check, Link2 } from "@/components/icons";
import { Sheet } from "./sheet";
import { call } from "./team-list";

// Turns a private link to a project on and off. Whoever has the link can look at the project, without an account.
export function LinkSheet({ project, onClose, onChange }: { project: { id: string; name: string; link: string | null }; onClose: () => void; onChange: (link: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState("");
  const url = project.link ? `${location.origin}/s/${project.link}` : "";
  const act = async (method: "POST" | "DELETE") => {
    setBusy(true);
    setErr("");
    const r = await call(`/api/projects/${project.id}/link`, method);
    setBusy(false);
    if (r.ok) { setCopied(false); onChange(method === "POST" ? r.link ?? null : null); }
    else setErr(r.error);
  };
  return (
    <Sheet title="Private link" onClose={onClose}>
      <p className="mt-1.5 text-[15px] text-graphite">{url ? "Anyone with this link can see the project and open a copy. It is not listed anywhere." : "Show this project to a client or a friend without publishing it. They do not need an account."}</p>
      {url && <input className="field mt-5 w-full" value={url} readOnly aria-label="Private link" onFocus={e => e.target.select()} />}
      {err && <p className="mt-3 text-[14px] text-danger" role="alert">{err}</p>}
      {url ? (
        <>
          <button type="button" className="btn btn-primary mt-4 w-full" onClick={async () => { await navigator.clipboard.writeText(url).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1800); }}>{copied ? <Check size={17} /> : <Link2 size={17} />}{copied ? "Copied" : "Copy link"}</button>
          <div className="mt-2.5 flex gap-2.5">
            <button type="button" className="btn btn-quiet flex-1" disabled={busy} onClick={() => act("POST")}>New link</button>
            <button type="button" className="btn btn-quiet flex-1 text-danger" disabled={busy} onClick={() => act("DELETE")}>Turn off</button>
          </div>
        </>
      ) : <button type="button" className="btn btn-primary mt-5 w-full" disabled={busy} onClick={() => act("POST")}><Link2 size={17} />Create link</button>}
    </Sheet>
  );
}
