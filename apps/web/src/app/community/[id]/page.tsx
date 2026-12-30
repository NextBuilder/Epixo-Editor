import { cache } from "react";
import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Download, Repeat2 } from "@/components/icons";
import { Ago } from "@/components/ago";
import { Comments } from "@/components/comments";
import { LikeButton, ReportButton, SaveButton, ShareButton } from "@/components/post-actions";
import { EditLink, FollowMaker, NotMine, PostTools } from "@/components/post-mine";
import { ScreenGallery } from "@/components/screen-gallery";
import { Named } from "@/components/tick";
import { Avatar } from "@/components/avatar";
import { findBoard } from "@/lib/data";
import { shortCount } from "@/lib/format";
import { firstStill, imagesOf, stillOf } from "@/lib/pictures-of";
import { listComments } from "@/lib/comments";
import { getPost } from "@/lib/posts";
import { currentUser } from "@/lib/server";

export const dynamic = "force-dynamic";

// Asked for by the title and by the page.
const read = cache(getPost);

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await read((await params).id);
  if (!p || p.hidden || p.suspended_at) return { title: "Project not found" };
  const img = imagesOf(p)[0];
  return {
    title: p.title,
    description: (p.description || `An LVGL screen for ${p.board_label} made in Epixo by ${p.name}.`).slice(0, 160),
    openGraph: { title: p.title, images: img ? [img] : undefined },
  };
}

export default async function PostPage({ params }: Props) {
  const { id } = await params, p = await read(id);
  if (!p) notFound();
  // Only a hidden project asks who is looking. Every other page is the same for everybody, so visitors share it.
  if (p.hidden || p.suspended_at) {
    const user = await currentUser();
    if (!user?.owner && user?.id !== p.owner_id) notFound();
  }
  const [origin, comments] = await Promise.all([p.remix_of ? getPost(p.remix_of) : null, listComments(p.id)]);
  const first = firstStill(p), images = imagesOf(p).map((src, i) => (i || !first ? stillOf(src) : first));
  const board = p.board_id ? findBoard(p.board_id) : null;
  const tags = p.tags ? p.tags.split(",").filter(Boolean) : [];
  const facts: [string, React.ReactNode][] = [
    ["Board", board ? <Link href={`/boards/${board.id}`} className="text-signal hover:underline">{p.board_label}</Link> : p.board_label || "Custom size"],
    ["Resolution", `${p.w} × ${p.h}${p.round ? ", round" : ""}`],
    ...([["Screens", images.length > 1 ? images.length : 0], ["Views", p.views], ["Remixes", p.remixes]] as [string, number][]).filter(([, n]) => n > 0).map(([k, n]): [string, string] => [k, shortCount(n)]),
  ];

  return (
    <div className="wrap pt-6">
      <Link href="/community" className="inline-flex items-center gap-0.5 text-[15px] text-signal hover:underline"><ChevronLeft size={18} />Community</Link>
      {p.hidden ? <p className="mt-4 rounded-2xl bg-amber-soft px-4 py-3 text-[15px] text-amber">{p.hidden === 2 ? "Waiting for approval. It joins the community once it has been checked." : "Hidden from the community. Only you and moderators can see it."}</p> : null}

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-14">
        <div className="min-w-0">
          <ScreenGallery images={images} w={p.w} h={p.h} round={!!p.round} title={p.title} />
          <div className="hidden lg:block">
            {p.description && <p className="mt-10 max-w-[64ch] whitespace-pre-wrap text-[17px] leading-relaxed">{p.description}</p>}
            <Comments postId={p.id} ownerId={p.owner_id} comments={comments} />
          </div>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <h1 className="t-title">{p.title}</h1>
          <div className="mt-5 flex items-center gap-3">
            <Link href={`/u/${p.handle}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar src={p.avatar} name={p.name} size={40} />
              <span className="min-w-0">
                <span className="block truncate font-medium hover:text-signal"><Named kind={p.badge}>{p.name}</Named></span>
                <span className="block truncate text-[13px] text-mist"><Ago at={p.created_at} /></span>
              </span>
            </Link>
            <FollowMaker id={p.id} handle={p.handle} />
          </div>
          {origin && !origin.hidden && (
            <p className="mt-4 flex items-center gap-2 text-[14px] text-graphite">
              <Repeat2 size={15} />
              Remix of <Link href={`/community/${origin.id}`} className="font-medium text-ink hover:text-signal">{origin.title}</Link>
            </p>
          )}

          <div className="mt-7 flex flex-col gap-2.5">
            <a href={`/editor?remix=${p.id}`} className="btn btn-primary btn-lg w-full"><Repeat2 size={18} />Remix in the editor</a>
            <EditLink id={p.id} />
            <div className="flex gap-2">
              <LikeButton id={p.id} likes={p.likes} />
              <SaveButton id={p.id} />
              <ShareButton title={p.title} className="flex-1" />
            </div>
          </div>

          {p.hire_open ? (
            <NotMine id={p.id}><Link href={`/u/${p.handle}#hire`} className="card card-hover mt-5 flex items-center gap-3 p-4">
              <span className="grid size-10 place-items-center rounded-xl bg-live-soft text-live"><span className="size-2.5 rounded-full bg-live" /></span>
              <span className="flex-1">
                <span className="block text-[15px] font-medium">{p.name.split(" ")[0]} is available for work</span>
                <span className="block text-[13px] text-mist">Send a project request</span>
              </span>
              <span className="text-[15px] text-signal">Hire</span>
            </Link></NotMine>
          ) : null}

          <div className="inset-group mt-6">
            {facts.map(([k, v]) => (
              <div key={k} className="row justify-between text-[15px]"><span className="text-graphite">{k}</span><span className="min-w-0 truncate text-right tabular-nums">{v}</span></div>
            ))}
          </div>

          {tags.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {tags.map(t => <Link key={t} href={`/community?tag=${t}`} className="chip h-8">#{t}</Link>)}
            </div>
          )}

          <div className="mt-6 flex items-center gap-5 text-[14px]">
            <a href={`/api/posts/${p.id}/project`} className="flex items-center gap-1.5 text-graphite hover:text-ink" download><Download size={15} />Project file</a>
            <NotMine id={p.id}><ReportButton id={p.id} /></NotMine>
          </div>
          <PostTools id={p.id} updated={p.updated_at} />
        </aside>

        <div className="lg:hidden">
          {p.description && <p className="whitespace-pre-wrap text-[17px] leading-relaxed">{p.description}</p>}
          <Comments postId={p.id} ownerId={p.owner_id} comments={comments} />
        </div>
      </div>
    </div>
  );
}
