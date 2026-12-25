import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { Repeat2 } from "@/components/icons";
import { LinkedScreens } from "@/components/linked-screens";
import { findBoard } from "@/lib/data";
import { timeAgo } from "@/lib/format";
import { linkedProject } from "@/lib/links";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ key: string }> };
export const metadata: Metadata = { title: "Shared project", robots: { index: false, follow: false }, referrer: "no-referrer" };

// A project its maker shows to whoever has this link.
export default async function SharedProject({ params }: Props) {
  const { key } = await params, p = await linkedProject(key);
  if (!p) notFound();
  const board = p.board_id ? findBoard(p.board_id) : null;
  return (
    <div className="wrap pt-10 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0">
          <h1 className="t-title break-words">{p.name}</h1>
          <Link href={`/u/${p.handle}`} className="mt-4 inline-flex items-center gap-2.5 text-[15px] hover:text-signal"><Avatar src={p.avatar} name={p.by} size={28} />{p.by}</Link>
        </div>
        <a href={`/editor?link=${key}`} className="btn btn-primary"><Repeat2 size={17} />Open a copy</a>
      </div>
      <div className="mt-9"><LinkedScreens link={key} w={p.w} h={p.h} round={!!board?.round} /></div>
      <p className="mt-6 text-center text-[14px] text-mist">{board ? <Link href={`/boards/${board.id}`} className="hover:text-signal">{p.board_label}</Link> : p.board_label || "Custom size"} · {p.w} × {p.h} · {timeAgo(p.updated_at)}</p>
    </div>
  );
}
