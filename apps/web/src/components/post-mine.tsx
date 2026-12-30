"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PencilLine } from "@/components/icons";
import { OwnerTools } from "./post-actions";
import { FollowButton } from "./profile/follow-button";
import { useMine } from "./use-post";

// Left out for the project's own maker.
export function NotMine({ id, children }: { id: string; children: ReactNode }) {
  return useMine(id)?.mine ? null : children;
}

export function FollowMaker({ id, handle }: { id: string; handle: string }) {
  const me = useMine(id);
  return me?.mine ? null : <FollowButton key={String(!!me?.following)} handle={handle} following={!!me?.following} small />;
}

export function EditLink({ id }: { id: string }) {
  const project = useMine(id)?.project;
  return project ? <a href={`/editor?open=${project}`} className="btn btn-quiet btn-lg w-full"><PencilLine size={17} />Edit</a> : null;
}

// The page may be a copy that is up to a minute old. A maker who has just changed the project gets the new one.
export function PostTools({ id, updated }: { id: string; updated: number }) {
  const me = useMine(id), router = useRouter(), old = !!me && (!!me.gone || (me.updated !== undefined && me.updated !== updated));
  useEffect(() => { if (old) router.refresh(); }, [old, router]);
  return <OwnerTools id={id} isOwner={!!me?.mine} manage={me?.manage} />;
}
