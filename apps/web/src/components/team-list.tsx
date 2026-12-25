"use client";

import Link from "@/components/link";
import { useState } from "react";
import { ChevronRight, Plus, Users } from "@/components/icons";
import type { Invite, Team } from "@/lib/teams";

type Answer = { id?: string; name?: string; link?: string; folder?: string };

export async function call(url: string, method: string, body?: unknown): Promise<Answer & { ok: boolean; error: string }> {
  try {
    const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const j = (await r.json().catch(() => ({}))) as Answer & { error?: string };
    return { ...j, ok: r.ok, error: r.ok ? "" : j.error ?? "That did not work. Try again." };
  } catch {
    return { ok: false, error: "You seem to be offline. Try again." };
  }
}

export const count = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

export function TeamMark({ size = 42 }: { size?: number }) {
  return <span className="grid shrink-0 place-items-center rounded-[28%] bg-signal/12 text-signal" style={{ width: size, height: size }} aria-hidden><Users size={size * 0.52} weight="fill" /></span>;
}

export function TeamList({ teams, invites, handle }: { teams: Team[]; invites: Invite[]; handle: string }) {
  const [asked, setAsked] = useState(invites);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const act = async (fn: () => Promise<void>) => { setBusy(true); setErr(""); await fn(); setBusy(false); };

  return (
    <div className="mx-auto max-w-[680px]">
      {err && <p className="mb-5 text-[15px] text-danger" role="alert">{err}</p>}
      {asked.map(t => (
        <section key={t.id} className="card mb-4 flex flex-wrap items-center gap-4 p-5" data-reveal>
          <TeamMark />
          <div className="min-w-0 flex-1 basis-48">
            <p className="truncate font-semibold">{t.name}</p>
            <p className="truncate text-[14px] text-mist">{t.by ? `${t.by} invited you` : "You are invited"}</p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-quiet btn-sm" disabled={busy} onClick={() => act(async () => {
              const r = await call(`/api/teams/${t.id}/members`, "DELETE", { handle });
              if (r.ok) setAsked(l => l.filter(x => x.id !== t.id));
              else setErr(r.error);
            })}>Decline</button>
            <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => act(async () => {
              const r = await call(`/api/teams/${t.id}/join`, "POST");
              if (r.ok) location.href = `/teams/${t.id}`;
              else setErr(r.error);
            })}>Join</button>
          </div>
        </section>
      ))}
      {teams.length > 0 && (
        <ul className="inset-group">
          {teams.map(t => (
            <li key={t.id}>
              <Link href={`/teams/${t.id}`} className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-fill">
                <TeamMark />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-medium">{t.name}</span>
                  <span className="block text-[14px] text-mist">{count(t.members, "person", "people")}, {count(t.projects, "project")}</span>
                </span>
                <ChevronRight size={16} className="text-mist" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form className={`card p-5 sm:p-6 ${teams.length || asked.length ? "mt-6" : ""}`} onSubmit={e => {
        e.preventDefault();
        act(async () => {
          const r = await call("/api/teams", "POST", { name });
          if (r.ok) location.href = `/teams/${r.id}?tab=people`;
          else setErr(r.error);
        });
      }}>
        <h2 className="text-[19px]">New team</h2>
        <p className="mt-1 text-[15px] text-mist">Design together, with shared projects and a shared library.</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <input className="field min-w-0 flex-1 basis-56" value={name} onChange={e => setName(e.target.value)} placeholder="Team name" aria-label="Team name" maxLength={40} required minLength={2} autoComplete="off" />
          <button className="btn btn-primary" disabled={busy || name.trim().length < 2}><Plus size={16} strokeWidth={2.4} />Create</button>
        </div>
      </form>
    </div>
  );
}
