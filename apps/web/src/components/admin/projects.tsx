"use client";

import { useEffect, useState } from "react";
import { ChevronRight, Star } from "@/components/icons";
import Link from "@/components/link";
import type { AdminPost } from "@/lib/admin";
import { Ago } from "../ago";
import { Field, Oops, Sheet, Sure, useAct } from "./kit";

const Shot = ({ p, size }: { p: AdminPost; size: string }) => (
  <span className={`stage grid shrink-0 place-items-center overflow-hidden rounded-xl! ${size}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {p.images[0] && <img src={p.images[0]} alt="" loading="lazy" decoding="async" className={`max-h-[86%] max-w-[86%] ${p.round ? "rounded-full" : "rounded-[4px]"}`} />}
  </span>
);

export function ProjectList({ posts }: { posts: AdminPost[] }) {
  const [open, setOpen] = useState<string | null>(null), post = posts.find(p => p.id === open);
  const { busy, err, act } = useAct();
  return (
    <>
      <Oops>{err}</Oops>
      <ul className="inset-group mt-6">
        {posts.map(p => (
          <li key={p.id} className="flex items-center hover:bg-fill">
            <button className="flex min-w-0 flex-1 items-center gap-3.5 px-4 py-3 text-left" onClick={() => setOpen(p.id)}>
              <Shot p={p} size="h-12 w-16" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[16px] font-medium"><span className="truncate">{p.title}</span>{p.featured_at && <Star size={14} weight="fill" className="shrink-0 text-signal" aria-label="Featured" />}</span>
                <span className="block truncate text-[14px] text-mist">@{p.handle}, <Ago at={p.created_at} small /></span>
              </span>
              {p.reports > 0 && <span className="tag tag-amber">{p.reports} {p.reports === 1 ? "report" : "reports"}</span>}
              {p.hidden === 1 && <span className="tag">Hidden</span>}
              {p.hidden !== 2 && <ChevronRight size={16} className="shrink-0 text-mist" />}
            </button>
            {p.hidden === 2 && <button className="btn btn-primary btn-sm mr-4" disabled={busy} onClick={() => act(`/api/admin/projects/${p.id}`, "PATCH", { shown: true })}>Approve</button>}
          </li>
        ))}
      </ul>
      {post && <ProjectSheet key={post.id} p={post} onClose={() => setOpen(null)} />}
    </>
  );
}

type More = { reports: { reason: string; created_at: number; handle: string }[]; comments: { id: string; body: string; created_at: number; handle: string }[] };

function ProjectSheet({ p, onClose }: { p: AdminPost; onClose: () => void }) {
  const [f, setF] = useState({ title: p.title, description: p.description, tags: p.tags }), [more, setMore] = useState<More | null>(null);
  const { busy, err, act } = useAct(), url = `/api/admin/projects/${p.id}`;
  useEffect(() => { fetch(url).then(r => (r.ok ? r.json() : null)).then(j => setMore(j as More | null)).catch(() => {}); }, [url]);
  const changed = Object.fromEntries((["title", "description", "tags"] as const).filter(k => f[k] !== p[k]).map(k => [k, f[k]]));
  return (
    <Sheet title={p.title} onClose={onClose} wide>
      <div className="flex flex-wrap items-center gap-5">
        <Shot p={p} size="h-32 w-44" />
        <div className="min-w-[200px] flex-1 text-[15px]">
          <Link href={`/u/${p.handle}`} className="text-signal hover:underline">@{p.handle}</Link>
          <p className="text-graphite">{p.board_label || `${p.w} × ${p.h}`}</p>
          <p className="text-mist">{p.views} views, {p.likes} likes, {p.remixes} remixes</p>
          <Link href={`/community/${p.id}`} className="mt-1 inline-block text-signal hover:underline">Open the page</Link>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <button className={`btn btn-sm ${p.hidden === 2 ? "btn-primary" : "btn-quiet"}`} disabled={busy} onClick={() => act(url, "PATCH", { shown: !!p.hidden })}>{p.hidden === 2 ? "Approve" : p.hidden ? "Show in the community" : "Hide"}</button>
        {p.hidden === 2 && <button className="btn btn-quiet btn-sm" disabled={busy} onClick={() => act(url, "PATCH", { shown: false })}>Decline</button>}
        {p.hidden === 0 && <button className="btn btn-quiet btn-sm" disabled={busy} onClick={() => act(url, "PATCH", { featured: !p.featured_at })}><Star size={15} weight={p.featured_at ? "fill" : "regular"} />{p.featured_at ? "Stop featuring" : "Feature"}</button>}
        <Sure label="Remove" sure="Remove for good" disabled={busy} onYes={() => act(url, "DELETE", undefined, onClose)} />
      </div>
      <Oops>{err}</Oops>
      {!!more?.reports.length && (
        <section className="mt-7">
          <h3 className="group-title font-sans tracking-normal">Reports</h3>
          <ul className="inset-group">{more.reports.map((r, i) => <li key={i} className="px-4 py-3 text-[15px]"><p>{r.reason}</p><p className="text-[13px] text-mist">@{r.handle}, <Ago at={r.created_at} small /></p></li>)}</ul>
          <button className="btn btn-quiet btn-sm mt-3" disabled={busy} onClick={() => act(url, "PATCH", { clear_reports: true }, () => setMore({ ...more, reports: [] }))}>Nothing wrong, clear reports</button>
        </section>
      )}
      <form className="mt-7 grid gap-4" onSubmit={e => { e.preventDefault(); act(url, "PATCH", changed); }}>
        <Field label="Title"><input className="field" value={f.title} maxLength={80} onChange={e => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Description"><textarea className="field" rows={4} value={f.description} maxLength={2000} onChange={e => setF({ ...f, description: e.target.value })} /></Field>
        <Field label="Tags"><input className="field" value={f.tags} maxLength={200} onChange={e => setF({ ...f, tags: e.target.value })} /></Field>
        <div><button className="btn btn-primary" disabled={busy || !Object.keys(changed).length}>Save</button></div>
      </form>
      {!!more?.comments.length && (
        <section className="mt-8">
          <h3 className="group-title font-sans tracking-normal">Comments</h3>
          <ul className="inset-group">
            {more.comments.map(c => (
              <li key={c.id} className="flex items-start gap-3 px-4 py-3 text-[15px]">
                <span className="min-w-0 flex-1"><span className="block whitespace-pre-wrap break-words">{c.body}</span><span className="text-[13px] text-mist">@{c.handle}, <Ago at={c.created_at} small /></span></span>
                <Sure label="Remove" sure="Remove" disabled={busy} onYes={() => act(`/api/admin/comments/${c.id}`, "DELETE", undefined, () => setMore({ ...more, comments: more.comments.filter(x => x.id !== c.id) }))} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </Sheet>
  );
}
