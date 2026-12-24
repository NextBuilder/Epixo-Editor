import Link from "@/components/link";
import { Heart, MessageCircle } from "@/components/icons";
import { Device, deviceWidth } from "./device";
import { Avatar } from "./avatar";
import { shortCount } from "@/lib/format";
import { firstImage, type PostRow } from "@/lib/posts";
import { Named } from "@/components/tick";
import { FadeImg } from "./motion/motion";

function Screen({ p, scale }: { p: PostRow; scale?: number }) {
  const img = firstImage(p);
  return (
    <Device w={p.w} h={p.h} round={!!p.round} width={deviceWidth(p.w, p.h, !!p.round, scale)}>
      {img ? <FadeImg src={img} className="block size-full object-cover" loading="lazy" /> : null}
    </Device>
  );
}

// On a maker's own profile the card names the board instead of the maker.
export function PostCard({ p, i = 0, own = false }: { p: PostRow; i?: number; own?: boolean }) {
  return (
    <article className="group" data-reveal style={{ "--i": i % 3 } as React.CSSProperties}>
      <Link href={`/community/${p.id}`} className="press stage block overflow-hidden" aria-label={p.title}>
        <div className="hover-device flex aspect-[4/3] items-center justify-center"><Screen p={p} /></div>
      </Link>
      <div className="mt-4 flex items-start gap-4 px-1">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-sans text-[17px] font-semibold leading-snug tracking-[-0.02em]">
            <Link href={`/community/${p.id}`} className="hover:text-signal">{p.title}</Link>
          </h3>
          <p className="mt-0.5 truncate text-[14px] text-mist">
            {own ? p.board_label || "Custom size" : <Link href={`/u/${p.handle}`} className="hover:text-ink"><Named kind={p.badge} size={13}>{p.name}</Named></Link>}
          </p>
        </div>
        {(p.likes > 0 || p.comments > 0) && (
          <div className="flex shrink-0 items-center gap-3 pt-[3px] text-[13px] tabular-nums text-mist">
            {p.likes > 0 && <span className="flex items-center gap-1" title="Likes"><Heart size={14} strokeWidth={2} />{shortCount(p.likes)}</span>}
            {p.comments > 0 && <span className="flex items-center gap-1" title="Comments"><MessageCircle size={14} strokeWidth={2} />{shortCount(p.comments)}</span>}
          </div>
        )}
      </div>
    </article>
  );
}

export function PostGrid({ posts, own }: { posts: PostRow[]; own?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p, i) => <PostCard key={p.id} p={p} i={i} own={own} />)}
    </div>
  );
}

// One project shown large, at the top of Community and of a profile.
export function FeaturedPost({ p, label, own = false }: { p: PostRow; label: string; own?: boolean }) {
  return (
    <article className="stage grid overflow-hidden rounded-[28px] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" data-reveal>
      <Link href={`/community/${p.id}`} className="hover-device flex min-h-[260px] items-center justify-center py-10 sm:min-h-[420px]" aria-label={p.title}>
        <Screen p={p} scale={0.92} />
      </Link>
      <div className="flex flex-col justify-center px-7 pb-9 sm:px-10 lg:py-10 lg:pl-4 lg:pr-14">
        <p className="text-[14px] font-medium text-mist">{label}</p>
        <h2 className="t-title mt-1.5"><Link href={`/community/${p.id}`} className="hover:text-signal">{p.title}</Link></h2>
        {p.description && <p className="mt-3 line-clamp-3 text-[17px] text-graphite">{p.description}</p>}
        {!own && (
          <Link href={`/u/${p.handle}`} className="mt-6 flex min-w-0 items-center gap-2.5 text-[15px] font-medium hover:text-signal">
            <Avatar src={p.avatar} name={p.name} size={28} /><Named kind={p.badge} size={15}>{p.name}</Named>
          </Link>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <a href={`/editor?remix=${p.id}`} className="btn btn-primary">Open in the editor</a>
          <Link href={`/community/${p.id}`} className="btn btn-link">View project</Link>
        </div>
      </div>
    </article>
  );
}
