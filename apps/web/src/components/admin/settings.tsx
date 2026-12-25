"use client";

import { useState } from "react";
import type { Settings } from "@/lib/settings";
import { Oops, Switch, useAct } from "./kit";

export function SiteSettings({ s, open, daily, free, aiReady, soon }: { s: Settings; open: boolean; daily: number; free: number; aiReady: boolean; soon: string }) {
  const { busy, err, act } = useAct();
  const save = (patch: Record<string, unknown>) => act("/api/admin/settings", "PATCH", patch);
  const line = (label: string, note: string, on: boolean, change: (v: boolean) => Record<string, unknown>) => (
    <div key={label} className="row py-2.5"><span className="min-w-0 flex-1"><span className="block text-[16px]">{label}</span>{note && <span className="block text-[13px] text-mist">{note}</span>}</span><Switch on={on} label={label} disabled={busy} onChange={v => save(change(v))} /></div>
  );
  return (
    <>
      <h1 className="t-title">Settings</h1>
      <p className="mt-2 text-[15px] text-graphite">Changes reach the whole site within about ten seconds.</p>
      <Oops>{err}</Oops>
      <section className="mt-7">
        <h2 className="group-title font-sans tracking-normal">Access</h2>
        <div className="inset-group">
          {line("Anyone can join", `When off, only you and your admins can sign in.${soon ? ` Keys for ${soon} sign-in are not added yet, so people would use GitHub.` : ""}`, open, v => ({ sign_in: v ? "open" : "admins" }))}
          {line("Approve projects first", "New and changed community projects wait until you or an admin approves them.", s.approve, v => ({ approve: v }))}
          {line("Pause all changes", "Everyone can still look around and use the editor. Only you and your admins can save.", s.read_only, v => ({ read_only: v }))}
        </div>
      </section>
      <section className="mt-8">
        <h2 className="group-title font-sans tracking-normal">Features</h2>
        <div className="inset-group">
          {line("Publishing", "Share projects with the community", s.publishing, v => ({ publishing: v }))}
          {line("Comments", "", s.comments, v => ({ comments: v }))}
          {line("Hire requests", "Contact makers who are available for work", s.hiring, v => ({ hiring: v }))}
          {line("New teams and invitations", "", s.teams, v => ({ teams: v }))}
          {line("AI design", aiReady ? "" : "Needs an AI key on the server before it can run.", s.ai, v => ({ ai: v }))}
          {line("AI app connections", "Lets Claude and other AI apps edit a maker's projects", s.connections, v => ({ connections: v }))}
        </div>
      </section>
      <section className="mt-8">
        <h2 className="group-title font-sans tracking-normal">AI limits</h2>
        <div className="inset-group">
          <Num label="AI requests a day, whole site" value={s.ai_daily} fallback={daily} busy={busy} onSave={v => save({ ai_daily: v })} />
          <Num label="AI credits for a new account" value={s.ai_free} fallback={free} busy={busy} onSave={v => save({ ai_free: v })} />
        </div>
      </section>
    </>
  );
}

function Num({ label, value, fallback, busy, onSave }: { label: string; value: number | null; fallback: number; busy: boolean; onSave: (v: number | null) => Promise<boolean> }) {
  const now = String(value ?? fallback), [v, setV] = useState(now);
  return (
    <form className="row py-2" onSubmit={e => { e.preventDefault(); onSave(v === "" ? null : Number(v)); }}>
      <label className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2 text-[16px]">{label}<input className="field w-28! text-right tabular-nums" inputMode="numeric" value={v} maxLength={6} placeholder={String(fallback)} onChange={e => setV(e.target.value.replace(/\D/g, ""))} /></label>
      <button className="btn btn-quiet btn-sm" disabled={busy || v === now}>Save</button>
    </form>
  );
}
