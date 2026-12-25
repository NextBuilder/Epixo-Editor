"use client";

import type { Badge } from "@/components/tick";
import { useEffect, useState } from "react";

export type Me = { user: { id: string; handle: string; name: string; avatar: string | null; badge: Badge; plan: string } | null; inbox?: number; invites?: number; offers?: number; unread?: number; staff?: boolean; notice?: { id: string; body: string; link: string; link_label: string } | null; ai: { enabled: boolean; credits?: number } };

let cache: Promise<Me> | null = null;

export function loadMe(fresh = false) {
  if (!cache || fresh) cache = fetch("/api/me", { cache: "no-store" }).then(r => r.json() as Promise<Me>).catch(() => ({ user: null, ai: { enabled: false } }));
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
// it, unless its last changes never reached the account.
export function forgetProject(always = false) {
  try {
    const sync = JSON.parse(localStorage.getItem("epixo.sync") ?? "null") as { rev?: number | null; dirty?: boolean } | null;
    if (always || (sync?.rev && !sync.dirty)) for (const k of ["epixo.project.v2", "epixo.project.v1", "epixo.sync"]) localStorage.removeItem(k);
  } catch {}
}

export async function signOut(everywhere = false) {
  const r = await fetch(`/api/auth/logout${everywhere ? "?all=1" : ""}`, { method: "POST" });
  if (r.ok) forgetProject();
  location.href = "/";
}
