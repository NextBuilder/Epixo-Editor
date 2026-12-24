"use client";

import Link from "@/components/link";
import { useState } from "react";
import { UserPlus, X } from "@/components/icons";
import { Named } from "@/components/tick";
import { ROLES, type Role } from "@/lib/roles";
import type { Member } from "@/lib/teams";
import { Avatar } from "./avatar";
import { call } from "./team-list";

const label = (role: Role) => ROLES.find(r => r[0] === role)![1];

function RolePicker({ value, onChange, disabled, name }: { value: Role; onChange: (r: Role) => void; disabled?: boolean; name: string }) {
  return (
    <select className="field w-auto! shrink-0 text-[15px]" value={value} onChange={e => onChange(e.target.value as Role)} disabled={disabled} aria-label={name}>
      {ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}

export function TeamPeople({ id, name, role, initial }: { id: string; name: string; role: Role; initial: Member[] }) {
  const owner = role === "owner";
  const [list, setList] = useState(initial);
  const [handle, setHandle] = useState("");
  const [as, setAs] = useState<Role>("editor");
  const [title, setTitle] = useState(name);
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const act = async (url: string, method: string, body: unknown, done: () => void) => {
    setBusy(true);
    setErr("");
    const r = await call(url, method, body);
    if (r.ok) done();
    else setErr(r.error);
    setBusy(false);
  };
  const me = list.find(m => m.you)!;
  const members = `/api/teams/${id}/members`;

  return (
    <div className="mx-auto max-w-[680px]">
      {err && <p className="mb-5 text-[15px] text-danger" role="alert">{err}</p>}
      {owner && (
        <form className="mb-6 flex flex-wrap gap-2.5" onSubmit={e => { e.preventDefault(); act(members, "POST", { handle, role: as }, () => location.reload()); }}>
          <input className="field min-w-0 flex-1 basis-48" value={handle} onChange={e => setHandle(e.target.value)} placeholder="@handle" aria-label="Epixo handle" autoCapitalize="off" autoComplete="off" spellCheck={false} maxLength={40} required />
          <RolePicker value={as} onChange={setAs} name="Role for the new person" />
          <button className="btn btn-primary" disabled={busy || handle.trim().length < 2}><UserPlus size={16} />Invite</button>
        </form>
      )}
      <ul className="inset-group">
        {list.map(m => (
          <li key={m.handle} className="flex items-center gap-3.5 px-4 py-3">
            <Avatar src={m.avatar} name={m.name} size={42} />
            <Link href={`/u/${m.handle}`} className="min-w-0 flex-1">
              <span className="block truncate text-[16px] font-medium"><Named kind={m.badge} size={15}>{m.name}</Named></span>
              <span className="block truncate text-[14px] text-mist">@{m.handle}{m.joined_at ? "" : ", invited"}</span>
            </Link>
            {owner && !m.you ? (
              <>
                <RolePicker value={m.role} disabled={busy} name={`Role of ${m.name}`} onChange={r => act(members, "PATCH", { handle: m.handle, role: r }, () => setList(l => l.map(x => (x.handle === m.handle ? { ...x, role: r } : x))))} />
                {ask === m.handle ? (
                  <button className="btn btn-sm shrink-0 bg-danger text-white" disabled={busy} onClick={() => act(members, "DELETE", { handle: m.handle }, () => setList(l => l.filter(x => x.handle !== m.handle)))}>Remove</button>
                ) : (
                  <button className="btn-icon grid shrink-0 place-items-center" onClick={() => setAsk(m.handle)} aria-label={`Remove ${m.name}`}><X size={16} /></button>
                )}
              </>
            ) : <span className="shrink-0 text-[15px] text-mist">{label(m.role)}</span>}
          </li>
        ))}
      </ul>
      <p className="group-note">If someone leaves, what they shared stays here and they keep a copy.</p>

      {owner && (
        <form className="mt-8" onSubmit={e => { e.preventDefault(); act(`/api/teams/${id}`, "PATCH", { name: title }, () => location.reload()); }}>
          <h2 className="group-title font-sans tracking-normal">Team name</h2>
          <div className="flex gap-2.5">
            <input className="field min-w-0 flex-1" value={title} onChange={e => setTitle(e.target.value)} aria-label="Team name" minLength={2} maxLength={40} required autoComplete="off" />
            <button className="btn btn-quiet" disabled={busy || title.trim() === name || title.trim().length < 2}>Rename</button>
          </div>
        </form>
      )}
      <div className="mt-8 flex flex-wrap justify-end gap-2.5">
        {ask === "leave" ? <button className="btn btn-sm bg-danger text-white" disabled={busy} onClick={() => act(members, "DELETE", { handle: me.handle }, () => { location.href = "/dashboard?tab=teams"; })}>Leave {name}</button>
          : (list.filter(m => m.role === "owner" && m.joined_at).length > 1 || !owner) && <button className="btn btn-quiet btn-sm text-danger" onClick={() => setAsk("leave")}>Leave team</button>}
        {owner && (ask === "delete" ? <button className="btn btn-sm bg-danger text-white" disabled={busy} onClick={() => act(`/api/teams/${id}`, "DELETE", undefined, () => { location.href = "/dashboard?tab=teams"; })}>Delete for everyone</button>
          : <button className="btn btn-quiet btn-sm text-danger" onClick={() => setAsk("delete")}>Delete team</button>)}
      </div>
      {ask === "delete" && <p className="group-note text-right">Each project goes back to the person who made it.</p>}
    </div>
  );
}
