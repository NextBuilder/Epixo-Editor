"use client";

import type { Badge } from "@/components/tick";
import { useEffect, useState } from "react";
import { HINT } from "@/lib/edge";

export type Me = { user: { id: string; handle: string; name: string; avatar: string | null; badge: Badge; plan: string } | null; inbox?: number; invites?: number; offers?: number; unread?: number; extra?: [href: string, label: string] };

// The server sets this cookie beside the real session, which scripts cannot see. It only saves a question that would be
// answered with "nobody": what anyone may see or do is decided by the server.
export const signedInHere = () => typeof document !== "undefined" && new RegExp(`(?:^|; )${HINT}=1`).test(document.cookie);

let cache: Promise<Me | undefined> | null = null;

// Nothing when it could not be found out. That is not the same as being signed out, so nobody is told to sign in again.
async function ask(): Promise<Me | undefined> {
  if (!signedInHere()) return { user: null };
  for (const wait of [0, 1000, 4000]) {
    if (wait) await new Promise(r => setTimeout(r, wait));
    try {
      const r = await fetch("/api/me", { cache: "no-store" });
      if (r.ok) return (await r.json()) as Me;
    } catch {}
  }
}

export function loadMe(fresh = false) {
  if (!cache || fresh) cache = ask();
  return cache;
}

export function useMe() {
  const [me, setMe] = useState<Me | undefined>(undefined);
  useEffect(() => {
    let live = true;
    loadMe().then(m => live && setMe(m));
    return () => {
      live = false;
    };
  }, []);
  return me;
}

// The editor keeps the open project in the browser. After signing out on a shared computer the next person must not see
// it. Changes that never reached the account wait out of sight until the same person signs in again.
export function forgetProject(always = false) {
  try {
    const sync = JSON.parse(localStorage.getItem("epixo.sync") ?? "null") as { pid?: string; rev?: number | null; dirty?: boolean; by?: string | null; key?: string } | null;
    const waits = !always && !!sync?.dirty, json = localStorage.getItem("epixo.project.v2");
    if (waits && sync.by && sync.pid && json) {
      const p = JSON.parse(json) as { name: string; updated?: number }, others = JSON.parse(localStorage.getItem("epixo.local.projects") ?? "{}");
      localStorage.removeItem("epixo.project.v2");
      localStorage.setItem("epixo.local.projects", JSON.stringify({ ...others, [sync.pid]: { kind: "epixo-project", name: p.name, updated: p.updated, json, rev: sync.rev, last: sync.key, by: sync.by } }));
    }
    if (always || sync?.by || (sync?.rev && !waits)) for (const k of ["epixo.project.v2", "epixo.project.v1", "epixo.sync"]) localStorage.removeItem(k);
    if (always) localStorage.removeItem("epixo.local.projects");
  } catch {}
}

export async function signOut(everywhere = false) {
  const r = await fetch(`/api/auth/logout${everywhere ? "?all=1" : ""}`, { method: "POST" });
  if (r.ok) forgetProject();
  location.href = "/";
}
