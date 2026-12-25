"use client";

import { useState } from "react";
import { ChevronRight } from "@/components/icons";
import { Avatar } from "@/components/avatar";
import Link from "@/components/link";
import { MakerBadge } from "@/components/maker-badge";
import { Named } from "@/components/tick";
import type { Person } from "@/lib/admin";
import type { BadgeLook } from "@/lib/badges";
import { ago } from "@/lib/format";
import { Field, Oops, Sheet, Sure, Switch, useAct } from "./kit";

type May = { people: boolean; badges: boolean; owner: boolean };

export function PeopleList({ people, badges, may }: { people: Person[]; badges: BadgeLook[]; may: May }) {
  const [open, setOpen] = useState<string | null>(null), person = people.find(p => p.id === open);
  return (
    <>
      <ul className="inset-group mt-6">
        {people.map(p => (
          <li key={p.id}>
            <button className="flex w-full items-center gap-3.5 px-4 py-3 text-left hover:bg-fill" onClick={() => setOpen(p.id)}>
              <Avatar src={p.avatar} name={p.name} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[16px] font-medium"><Named kind={p.badge} size={15}>{p.name}</Named></span>
                <span className="block truncate text-[14px] text-mist">@{p.handle}, joined {ago(p.created_at)}</span>
              </span>
              {p.suspended_at ? <span className="tag tag-amber">Suspended</span> : <span className="hidden text-[14px] text-mist sm:block">{p.posts ? `${p.posts} published` : ""}</span>}
              <ChevronRight size={16} className="shrink-0 text-mist" />
            </button>
          </li>
        ))}
      </ul>
      {person && <PersonSheet key={person.id} p={person} badges={badges} may={may} onClose={() => setOpen(null)} />}
    </>
  );
}

function PersonSheet({ p, badges, may, onClose }: { p: Person; badges: BadgeLook[]; may: May; onClose: () => void }) {
  const start = { name: p.name, handle: p.handle, headline: p.headline, bio: p.bio, location: p.location, ai_credits: String(p.ai_credits) };
  const [f, setF] = useState(start), [note, setNote] = useState(""), [confirm, setConfirm] = useState("");
  const { busy, err, act } = useAct(), url = `/api/admin/people/${p.id}`;
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const changed = Object.fromEntries((Object.keys(f) as (keyof typeof f)[]).filter(k => f[k] !== start[k]).map(k => [k, k === "ai_credits" ? Number(f[k]) || 0 : f[k]]));
  return (
    <Sheet title={p.name} onClose={onClose} wide>
      <div className="flex items-center gap-4">
        <Avatar src={p.avatar} name={p.name} size={60} />
        <div className="min-w-0 text-[15px]">
          <Link href={`/u/${p.handle}`} className="text-signal hover:underline">@{p.handle}</Link>
          <p className="text-graphite">{p.provider} account, {p.projects} saved {p.projects === 1 ? "project" : "projects"}, {p.posts} published</p>
          <p className="text-mist">{p.seen_at ? `Last here ${ago(p.seen_at)}` : "Not signed in now"}</p>
        </div>
      </div>
      {p.locked ? <p className="mt-6 rounded-2xl bg-fill px-4 py-3 text-[15px] text-graphite">{p.admin ? "This is an admin. Only the owner can change this account." : "This is the owner. Nobody can change this account from here."}</p> : (
        <>
          {may.badges && (
            <section className="mt-7">
              <div className="inset-group">
                <div className="row py-2"><span className="flex-1 text-[16px]">Verified maker</span><Switch on={!!p.verified} label="Verified maker" disabled={busy} onChange={v => act(url, "PATCH", { verified: v })} /></div>
                {badges.map(b => {
                  const has = p.badges.includes(b.id);
                  return <div key={b.id} className="row py-2"><span className="flex-1"><MakerBadge badge={b} /></span><Switch on={has} label={b.name} disabled={busy} onChange={v => act(url, "PATCH", { badges: v ? [...p.badges, b.id] : p.badges.filter(x => x !== b.id) })} /></div>;
                })}
              </div>
            </section>
          )}
          {may.people && (
            <>
              <form className="mt-7 grid gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); act(url, "PATCH", changed, onClose); }}>
                <Field label="Name"><input className="field" value={f.name} maxLength={60} onChange={set("name")} /></Field>
                <Field label="Handle"><input className="field" value={f.handle} maxLength={20} onChange={set("handle")} autoCapitalize="off" spellCheck={false} /></Field>
                <Field label="Location"><input className="field" value={f.location} maxLength={60} onChange={set("location")} /></Field>
                <Field label="AI credits"><input className="field" inputMode="numeric" value={f.ai_credits} maxLength={6} onChange={e => setF({ ...f, ai_credits: e.target.value.replace(/\D/g, "") })} /></Field>
                <div className="sm:col-span-2"><Field label="Headline"><input className="field" value={f.headline} maxLength={90} onChange={set("headline")} /></Field></div>
                <div className="sm:col-span-2"><Field label="About"><textarea className="field" rows={3} value={f.bio} maxLength={500} onChange={set("bio")} /></Field></div>
                <div className="sm:col-span-2"><button className="btn btn-primary" disabled={busy || !Object.keys(changed).length}>Save</button></div>
              </form>
              <section className="mt-8 border-t border-line pt-6">
                {p.suspended_at ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="flex-1 text-[15px] text-graphite">Suspended {ago(p.suspended_at)}{p.suspend_note && `: ${p.suspend_note}`}</p>
                    <button className="btn btn-quiet btn-sm" disabled={busy} onClick={() => act(url, "PATCH", { suspended: false })}>Restore account</button>
                  </div>
                ) : (
                  <>
                    <Field label="Suspend this account"><input className="field" value={note} maxLength={200} onChange={e => setNote(e.target.value)} placeholder="Reason, seen only by admins" /></Field>
                    <p className="mt-2 text-[14px] text-mist">They are signed out at once and cannot sign in. Their profile and projects leave the community until you restore them.</p>
                    <div className="mt-3"><Sure label="Suspend" sure="Suspend now" disabled={busy} onYes={() => act(url, "PATCH", { suspended: true, note })} /></div>
                  </>
                )}
              </section>
            </>
          )}
          {may.owner && (
            <section className="mt-7 border-t border-line pt-6">
              <Field label="Delete this account"><input className="field" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder={`Type ${p.handle} to confirm`} autoCapitalize="off" spellCheck={false} /></Field>
              <p className="mt-2 text-[14px] text-mist">Removes the account with every project, picture and comment. This cannot be undone.</p>
              <button className="btn btn-sm mt-3 bg-danger text-white" disabled={busy || confirm.trim().toLowerCase() !== p.handle} onClick={() => act(url, "DELETE", { confirm }, onClose)}>Delete account</button>
            </section>
          )}
        </>
      )}
      <Oops>{err}</Oops>
    </Sheet>
  );
}
