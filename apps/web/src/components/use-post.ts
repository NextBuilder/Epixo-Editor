"use client";

import { useEffect, useState } from "react";
import type { Comment } from "@/lib/comments";
import { signedInHere } from "./use-me";

type Mine = { user: { id: string; name: string; avatar: string | null } | null; mine?: boolean; project?: string | null; manage?: string; updated?: number; likes?: number; liked?: boolean; saved?: boolean; following?: boolean; comments?: Comment[]; gone?: boolean };

// Several parts of the page ask at the same moment, and share one answer.
const asked = new Map<string, Promise<Mine | null>>();
function ask(id: string) {
  let p = asked.get(id);
  if (!p) {
    p = signedInHere() ? fetch(`/api/posts/${id}/me`, { cache: "no-store" }).then(r => (r.ok ? (r.json() as Promise<Mine>) : r.status === 404 ? { user: null, gone: true } : null)).catch(() => null) : Promise.resolve({ user: null });
    asked.set(id, p);
    setTimeout(() => asked.delete(id), 2000);
  }
  return p;
}

// What this page means to the person looking at it, or undefined until that is known. Null when it could not be found out.
export function useMine(id: string) {
  const [mine, setMine] = useState<Mine | null>();
  useEffect(() => {
    let live = true;
    ask(id).then(m => live && setMine(m));
    return () => { live = false; };
  }, [id]);
  return mine;
}
