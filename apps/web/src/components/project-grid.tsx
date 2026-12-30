"use client";

import Link from "@/components/link";
import { useEffect, useRef, useState } from "react";
import { Copy, Eye, ExternalLink, Folder, Link2, MoreHorizontal, Plus, Search, Transfer, Trash2, Users, X } from "@/components/icons";
import { Device, deviceWidth } from "./device";
import { openedProject, renderStill } from "@/lib/lvgl";
import { canEdit, type Role } from "@/lib/roles";
import { newProjectId } from "@/lib/format";
import { Ago } from "./ago";
import { FolderSheet } from "./folder-sheet";
import { LinkSheet } from "./link-sheet";
import { TransferSheet } from "./transfer";

type Proj = { name: string; pid?: string; cur?: string; board?: { round?: boolean }; screens: { id: string }[] };
export type ProjectRow = { id: string; name: string; board_label: string | null; w: number; h: number; screens: number; updated_at: number; post_id: string | null; team_id: string | null; team: string | null; by: string; role: Role; mine: number; to: string | null; folder: string; link: string | null };
type TeamRef = { id: string; name: string; role: Role };

// Draws the project's first screen with LVGL once the card scrolls into view.
function Thumb({ p }: { p: ProjectRow }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [round, setRound] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const el = cv.current!;
    let dead = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      try {
        const proj = (await openedProject(await (await fetch(`/api/projects/${p.id}`, { cache: "no-store" })).json())) as Proj | null;
        if (dead || !proj) return;
        setRound(!!proj.board?.round);
        const s = Math.max(0, proj.screens.findIndex((x: { id: string }) => x.id === proj.cur));
        await renderStill(el, proj, s);
        if (!dead) setDone(true);
      } catch {}
    }, { rootMargin: "300px" });
    io.observe(el);
    return () => { dead = true; io.disconnect(); };
  }, [p.id, p.updated_at]);
  return (
    <Device w={p.w} h={p.h} round={round} width={deviceWidth(p.w, p.h, round)}>
      {!done && <span className="shimmer-dark absolute inset-0" aria-hidden />}
      <canvas ref={cv} width={p.w} height={p.h} className={`block size-full transition-opacity duration-500 ${done ? "opacity-100" : "opacity-0"}`} aria-hidden />
    </Device>
  );
}

const send = (url: string, method: string, body?: unknown) => fetch(url, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
const item = "flex h-10 w-full items-center gap-3 rounded-xl px-2.5 text-left text-[15px] hover:bg-fill";

// The maker's projects, or those of one team when "team" is given.
export function ProjectGrid({ initial, teams, team }: { initial: ProjectRow[]; teams: TeamRef[]; team?: TeamRef }) {
  const [list, setList] = useState(initial);
  const [menu, setMenu] = useState<string | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [give, setGive] = useState<ProjectRow | null>(null);
  const [link, setLink] = useState<ProjectRow | null>(null);
  const [move, setMove] = useState<ProjectRow | null>(null);
  const [q, setQ] = useState("");
  const [folder, setFolder] = useState("");
  const [sort, setSort] = useState<"new" | "name">("new");
  const change = (id: string, to: Partial<ProjectRow>) => setList(l => l.map(x => (x.id === id ? { ...x, ...to } : x)));
  const folders = [...new Set(list.map(p => p.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b)), inside = folders.includes(folder) ? folder : "";
  const word = q.trim().toLowerCase();
  const shown = list.filter(p => (word ? `${p.name} ${p.board_label ?? ""} ${p.folder} ${p.team ?? ""}`.toLowerCase().includes(word) : !inside || p.folder === inside));
  if (sort === "name") shown.sort((a, b) => a.name.localeCompare(b.name));
  const homes = teams.filter(t => canEdit(t.role));
  const share = async (p: ProjectRow, to: TeamRef | null) => {
    setMenu(null);
    setErr("");
    const r = await send(`/api/projects/${p.id}`, "PATCH", { team: to?.id ?? null });
    if (!r.ok) return setErr(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "That did not work. Try again.");
    setList(l => (team && !to ? l.filter(x => x.id !== p.id) : l.map(x => (x.id === p.id ? { ...x, team_id: to?.id ?? null, team: to?.name ?? null } : x))));
  };
  const takeBack = async (p: ProjectRow) => {
    setMenu(null);
    const r = await send(`/api/projects/${p.id}/transfer`, "DELETE");
    if (r.ok) setList(l => l.map(x => (x.id === p.id ? { ...x, to: null } : x)));
    else setErr("That did not work. Try again.");
  };
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    addEventListener("pointerdown", close);
    return () => removeEventListener("pointerdown", close);
  }, [menu]);

  return (
    <>
    {give && <TransferSheet project={give} onClose={() => setGive(null)} onSent={to => { setList(l => l.map(x => (x.id === give.id ? { ...x, to } : x))); setGive(null); }} />}
    {link && <LinkSheet project={link} onClose={() => setLink(null)} onChange={to => { change(link.id, { link: to }); setLink({ ...link, link: to }); }} />}
    {move && <FolderSheet project={move} folders={folders} onClose={() => setMove(null)} onMoved={to => { change(move.id, { folder: to }); setMove(null); }} />}
    {(list.length > 5 || folders.length > 0) && (
      <div className="mb-7 flex flex-wrap items-center gap-2.5">
        <label className="search flex h-10 min-w-0 flex-1 basis-56 items-center gap-2.5 rounded-xl bg-fill px-3.5 text-mist sm:max-w-[300px]"><Search size={16} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label="Search your projects" className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-mist" /></label>
        {folders.length > 0 && <div className="flex flex-wrap gap-2" role="group" aria-label="Folders">{["", ...folders].map(f => <button key={f} className="chip" data-on={inside === f} aria-pressed={inside === f} onClick={() => setFolder(f)}>{f ? <Folder size={15} /> : null}{f || "All"}</button>)}</div>}
        <button className="chip ml-auto" onClick={() => setSort(s => (s === "new" ? "name" : "new"))}>{sort === "new" ? "Newest first" : "A to Z"}</button>
      </div>
    )}
    {err && <p className="mb-5 text-[15px] text-danger" role="alert">{err}</p>}
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {!team && !word && <a href="/editor?new=1" className="press stage flex aspect-[4/3] flex-col items-center justify-center gap-3 text-graphite transition-colors hover:text-signal">
        <span className="grid size-14 place-items-center rounded-full bg-card shadow-[var(--shadow-card)]"><Plus size={26} strokeWidth={2} /></span>
        <span className="text-[15px] font-medium">New project</span>
      </a>}
      {shown.map(p => (
        <div key={p.id} className="group relative">
          <a href={`/editor?open=${p.id}`} className="press stage hover-device flex aspect-[4/3] items-center justify-center overflow-hidden" aria-label={`Open ${p.name}`}>
            <Thumb p={p} />
          </a>
          <div className="mt-3 flex items-start gap-2 px-1">
            <a href={`/editor?open=${p.id}`} className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold tracking-[-0.01em] hover:text-signal">{p.name}</p>
              <p className="truncate text-[13px] text-mist">{p.to ? `Waiting for @${p.to}` : p.post_id ? "Published" : <Ago at={p.updated_at} />} · {team && !p.mine ? p.by : !team && p.team ? p.team : p.board_label || `${p.w} × ${p.h}`}{p.link ? " · Private link" : ""}</p>
            </a>
            <div className="relative" onPointerDown={e => e.stopPropagation()}>
              <button className="btn-icon grid place-items-center" onClick={() => { setMenu(m => (m === p.id ? null : p.id)); setAsk(null); }} aria-label={`More for ${p.name}`} aria-expanded={menu === p.id}>
                <MoreHorizontal size={18} />
              </button>
              {menu === p.id && (
                <div className="scale-in absolute bottom-10 right-0 z-20 w-56 origin-bottom-right rounded-2xl bg-raised p-1.5 shadow-[var(--shadow-float)]" role="menu">
                  <a href={`/editor?open=${p.id}`} className={item} role="menuitem"><ExternalLink size={16} className="text-graphite" />Open</a>
                  {p.post_id && <Link href={`/community/${p.post_id}`} className={item} role="menuitem"><Eye size={16} className="text-graphite" />View in Community</Link>}
                  <button className={item} role="menuitem" onClick={async () => {
                    const proj = (await (await fetch(`/api/projects/${p.id}`)).json()) as Proj;
                    const id = newProjectId();
                    proj.name = `${proj.name} copy`.slice(0, 80);
                    proj.pid = id;
                    const r = await fetch(`/api/projects/${id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(proj) });
                    if (r.ok && team) location.href = "/dashboard";
                    else if (r.ok) setList(l => [{ ...p, id, name: proj.name, post_id: null, team_id: null, team: null, to: null, link: null, updated_at: Math.floor(Date.now() / 1000) }, ...l]);
                    setMenu(null);
                  }}><Copy size={16} className="text-graphite" />{team ? "Copy to your projects" : "Duplicate"}</button>
                  {!team && p.mine ? <button className={item} role="menuitem" onClick={() => { setMenu(null); setMove(p); }}><Folder size={16} className="text-graphite" />Move to folder</button> : null}
                  {!team && p.mine ? <button className={item} role="menuitem" onClick={() => { setMenu(null); setLink(p); }}><Link2 size={16} className="text-graphite" />Private link</button> : null}
                  {!team && !p.team_id && homes.length > 0 && (
                    <>
                      <div className="divider mx-2.5 my-1" />
                      <p className="px-2.5 pb-1 pt-1.5 text-[13px] text-mist">Share with</p>
                      <div className="max-h-40 overflow-y-auto">
                        {homes.map(t => <button key={t.id} className={item} role="menuitem" onClick={() => share(p, t)}><Users size={16} className="shrink-0 text-graphite" /><span className="truncate">{t.name}</span></button>)}
                      </div>
                    </>
                  )}
                  {p.team_id && (p.mine || team?.role === "owner") ? <button className={item} role="menuitem" onClick={() => share(p, null)}><X size={16} className="text-graphite" />Stop sharing</button> : null}
                  {!team && p.mine ? (p.to
                    ? <button className={item} role="menuitem" onClick={() => takeBack(p)}><X size={16} className="text-graphite" />Cancel transfer</button>
                    : <button className={item} role="menuitem" onClick={() => { setMenu(null); setGive(p); }}><Transfer size={16} className="text-graphite" />Transfer</button>) : null}
                  {p.mine ? <div className="divider mx-2.5 my-1" /> : null}
                  {!p.mine ? null : ask === p.id ? (
                    <button className="flex h-10 w-full items-center gap-3 rounded-xl bg-danger-soft px-2.5 text-[15px] font-medium text-danger" role="menuitem" onClick={async () => {
                      const r = await fetch(`/api/projects/${p.id}`, { method: "DELETE" });
                      if (r.ok) setList(l => l.filter(x => x.id !== p.id));
                      setMenu(null);
                    }}><Trash2 size={16} />Delete for good</button>
                  ) : (
                    <button className="flex h-10 w-full items-center gap-3 rounded-xl px-2.5 text-[15px] text-danger hover:bg-fill" role="menuitem" onClick={() => setAsk(p.id)}><Trash2 size={16} />Delete</button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
      {word && !shown.length ? <p className="col-span-full py-10 text-center text-[15px] text-mist">Nothing found for “{q.trim()}”.</p> : null}
    </div>
    </>
  );
}
