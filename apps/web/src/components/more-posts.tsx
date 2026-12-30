"use client";

import { useState } from "react";
import type { PostRow } from "@/lib/posts";
import { PostGrid } from "./post-card";

type Part = { posts: PostRow[]; next: string | null };
// What was already opened, so coming back to the list finds it as it was left.
const kept = new Map<string, Part>();

export function MorePosts({ address, next, shown }: { address: string; next: string; shown: string[] }) {
  const [part, setPart] = useState<Part>(() => kept.get(address + next) ?? { posts: [], next });
  const [state, setState] = useState<"" | "busy" | "lost">("");
  const link = (after: string) => `${address}${address.includes("?") ? "&" : "?"}after=${encodeURIComponent(after)}`;
  async function more() {
    setState("busy");
    try {
      const r = await fetch(link(part.next!).replace("/community", "/api/posts"));
      if (!r.ok) throw r;
      const got = (await r.json()) as Part, have = new Set([...shown, ...part.posts.map(p => p.id)]);
      // The order can change while someone is reading, so a project may come by twice.
      const all = { posts: [...part.posts, ...got.posts.filter(p => !have.has(p.id))], next: got.next };
      kept.set(address + next, all);
      setPart(all);
      setState("");
    } catch { setState("lost"); }
  }
  return (
    <>
      {part.posts.length > 0 && <div className="mt-12"><PostGrid posts={part.posts} /></div>}
      {part.next && (
        <div className="mt-14 text-center">
          <a href={link(part.next)} aria-busy={state === "busy"} className="btn btn-quiet" onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (state !== "busy") more(); }}>Show more</a>
          {state === "lost" && <p className="mt-3 text-[15px] text-graphite" role="status">That did not load. Try again.</p>}
        </div>
      )}
    </>
  );
}
