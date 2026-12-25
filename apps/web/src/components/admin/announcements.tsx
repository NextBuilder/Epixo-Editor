"use client";

import { useState } from "react";
import { Empty } from "@/components/empty";
import { timeAgo } from "@/lib/format";
import { Field, Oops, Sure, Switch, useAct } from "./kit";

export type Notice = { id: string; body: string; link: string; link_label: string; live: number; ends_at: number | null; created_at: number; ended: number };
const EMPTY = { body: "", link: "", link_label: "", days: 7 };

export function AnnouncementManager({ list }: { list: Notice[] }) {
  const [f, setF] = useState(EMPTY), { busy, err, act } = useAct(), showing = list.find(n => n.live && !n.ended)?.id;
  return (
    <>
      <h1 className="t-title">Announcements</h1>
      <form className="card mt-6 grid gap-4 p-5" onSubmit={e => { e.preventDefault(); act("/api/admin/announcements", "POST", { ...f, live: true }, () => setF(EMPTY)); }}>
        <Field label="Message"><input className="field" value={f.body} maxLength={160} onChange={e => setF({ ...f, body: e.target.value })} placeholder="Shown to everyone at the top of the site" /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Link"><input className="field" value={f.link} maxLength={200} onChange={e => setF({ ...f, link: e.target.value })} placeholder="/templates" autoCapitalize="off" spellCheck={false} /></Field>
          <Field label="Link text"><input className="field" value={f.link_label} maxLength={30} onChange={e => setF({ ...f, link_label: e.target.value })} placeholder="Learn more" /></Field>
          <Field label="Show for"><select className="field" value={f.days} onChange={e => setF({ ...f, days: Number(e.target.value) })}><option value={1}>1 day</option><option value={7}>7 days</option><option value={30}>30 days</option><option value={0}>Until I stop it</option></select></Field>
        </div>
        <div><button className="btn btn-primary" disabled={busy || f.body.trim().length < 3}>Post</button></div>
        <Oops>{err}</Oops>
      </form>
      {list.length ? (
        <ul className="inset-group mt-6">
          {list.map(n => (
            <li key={n.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <span className="min-w-[200px] flex-1"><span className="block text-[16px]">{n.body}</span><span className="text-[14px] text-mist">{timeAgo(n.created_at)}{n.ended ? ", finished" : n.id === showing ? "" : n.live ? ", waiting behind a newer one" : ", paused"}</span></span>
              {n.id === showing && <span className="tag tag-live">Showing</span>}
              <Sure label="Remove" sure="Remove" disabled={busy} onYes={() => act(`/api/admin/announcements/${n.id}`, "DELETE")} />
              {!n.ended && <Switch on={!!n.live} label="Show this announcement" disabled={busy} onChange={v => act(`/api/admin/announcements/${n.id}`, "PATCH", { live: v })} />}
            </li>
          ))}
        </ul>
      ) : <div className="mt-6"><Empty title="Nothing posted" body="One message shows at a time, the newest first." /></div>}
    </>
  );
}
