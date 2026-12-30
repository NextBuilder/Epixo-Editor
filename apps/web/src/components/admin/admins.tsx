"use client";

import { useState } from "react";
import { ChevronRight, UserPlus } from "@/components/icons";
import { Avatar } from "@/components/avatar";
import { Named } from "@/components/tick";
import { PERMISSIONS, ROLE_PRESETS, type Permission } from "@/lib/access";
import { Ago } from "../ago";
import { Field, Oops, Sheet, Sure, Switch, useAct } from "./kit";

export type AdminRow = { id: string; handle: string; name: string; avatar: string | null; title: string; permissions: Permission[]; protected: number | null; acted_at: number | null };
const NEW: AdminRow = { id: "", handle: "", name: "", avatar: null, title: "Moderator", permissions: ["projects"], protected: null, acted_at: null };

export function AdminManager({ owner, admins }: { owner: { handle: string; name: string; avatar: string | null }; admins: AdminRow[] }) {
  const [open, setOpen] = useState<AdminRow | null>(null);
  return (
    <>
      <div className="flex items-center justify-between gap-4"><h1 className="t-title">Admins</h1><button className="btn btn-primary btn-sm" onClick={() => setOpen(NEW)}><UserPlus size={16} />Add an admin</button></div>
      <ul className="inset-group mt-6">
        <li className="flex items-center gap-3.5 px-4 py-3">
          <Avatar src={owner.avatar} name={owner.name} size={40} />
          <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-medium"><Named kind="admin" size={15}>{owner.name}</Named></span><span className="block truncate text-[14px] text-mist">@{owner.handle}</span></span>
          <span className="tag tag-signal">Owner</span>
        </li>
        {admins.map(a => (
          <li key={a.id}>
            <button className="flex w-full items-center gap-3.5 px-4 py-3 text-left hover:bg-fill" onClick={() => setOpen(a)}>
              <Avatar src={a.avatar} name={a.name} size={40} />
              <span className="min-w-0 flex-1"><span className="block truncate text-[16px] font-medium"><Named kind="admin" size={15}>{a.name}</Named></span><span className="block truncate text-[14px] text-mist">{a.title}{!!a.acted_at && <>, last change <Ago at={a.acted_at} small /></>}</span></span>
              {!a.protected && <span className="tag tag-amber">No two-factor yet</span>}
              <ChevronRight size={16} className="shrink-0 text-mist" />
            </button>
          </li>
        ))}
      </ul>
      <p className="group-note">Only you can add, change or remove admins. Nobody can become owner, not even from this dashboard.</p>
      {open && <AdminSheet key={open.id} was={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function AdminSheet({ was, onClose }: { was: AdminRow; onClose: () => void }) {
  const [handle, setHandle] = useState(""), [title, setTitle] = useState(was.title), [perms, setPerms] = useState(was.permissions);
  const { busy, err, act } = useAct(), url = (id: string) => `/api/admin/admins/${encodeURIComponent(id)}`;
  return (
    <Sheet title={was.id ? was.name : "Add an admin"} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); act(url(was.id || handle.trim()), "PUT", { title, permissions: perms }, onClose); }}>
        <div className="grid gap-5">
          {!was.id && <Field label="Their Epixo handle"><input className="field" value={handle} onChange={e => setHandle(e.target.value)} placeholder="@handle" autoCapitalize="off" autoComplete="off" spellCheck={false} autoFocus /></Field>}
          <div>
            <Field label="Role"><input className="field" value={title} maxLength={30} onChange={e => setTitle(e.target.value)} /></Field>
            <div className="mt-2.5 flex flex-wrap gap-1.5">{ROLE_PRESETS.map(([name, list]) => <button type="button" key={name} className="chip" data-on={title === name && list.length === perms.length && list.every(p => perms.includes(p))} onClick={() => { setTitle(name); setPerms(list); }}>{name}</button>)}</div>
          </div>
          <div>
            <p className="mb-1.5 text-[14px] font-medium text-graphite">May</p>
            <div className="inset-group">{PERMISSIONS.map(([k, label, note]) => <div key={k} className="row py-2.5"><span className="min-w-0 flex-1"><span className="block text-[16px]">{label}</span><span className="block text-[13px] text-mist">{note}</span></span><Switch on={perms.includes(k)} label={label} onChange={v => setPerms(v ? [...perms, k] : perms.filter(p => p !== k))} /></div>)}</div>
          </div>
        </div>
        <Oops>{err}</Oops>
        <button className="btn btn-primary mt-6 w-full" disabled={busy || !perms.length || title.trim().length < 2 || (!was.id && handle.trim().length < 2)}>{was.id ? "Save" : "Make admin"}</button>
        {was.id && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {!!was.protected && <Sure label="Reset two-factor" sure="Reset and sign out" disabled={busy} onYes={() => act(url(was.id), "PATCH", undefined, onClose)} />}
            <Sure label="Remove as admin" sure="Remove now" disabled={busy} onYes={() => act(url(was.id), "DELETE", undefined, onClose)} />
          </div>
        )}
      </form>
    </Sheet>
  );
}
