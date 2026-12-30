import type { Metadata } from "next";
import Link from "@/components/link";
import { Search } from "@/components/icons";
import { Empty } from "@/components/empty";
import { MorePosts } from "@/components/more-posts";
import { FeaturedPost, PostGrid } from "@/components/post-card";
import { currentUser } from "@/lib/server";
import { communityPart, readFilters, type Filters } from "@/lib/community";
import { postBrands } from "@/lib/posts";
import { tooShort } from "@/lib/words";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Community",
  description: "LVGL screens made by makers in Epixo. Open any project in the editor, remix it for your board and publish your own version.",
};

const SORTS = [["trending", "Trending"], ["new", "New"], ["top", "Top"], ["following", "Following"]] as const;

export default async function Community({ searchParams }: { searchParams: Promise<Filters> }) {
  const f = readFilters(await searchParams), { view, q, brand, tag } = f, following = view === "following", short = tooShort(q);
  const user = following ? await currentUser() : null;
  const [{ posts, next }, brands] = await Promise.all([communityPart(f, user?.id), postBrands()]);
  const href = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const m = { q: q || undefined, brand, sort: view === "trending" ? undefined : view, tag, ...o };
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, v);
    const s = u.toString();
    return s ? `/community?${s}` : "/community";
  };
  const filtered = !!(q || brand || tag);
  const lead = view === "trending" && !filtered && !f.after && posts.length > 3 ? posts[0] : null;

  return (
    <div className="wrap pt-12 sm:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="t-display">Community</h1>
          <p className="t-lead mt-3 max-w-xl">Screens made by makers. Open one and make it yours.</p>
        </div>
        <a href="/editor" className="btn btn-primary btn-sm">Share your work</a>
      </div>

      <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-center">
        <nav className="seg self-start" aria-label="Sort">
          {SORTS.map(([k, label]) => (
            <Link key={k} href={href({ sort: k === "trending" ? undefined : k })} data-on={view === k} aria-current={view === k ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        <form action="/community" className="search md:ml-auto md:w-80" role="search">
          <Search size={16} />
          <input name="q" defaultValue={q} placeholder="Search" aria-label="Search projects" />
          {brand && <input type="hidden" name="brand" value={brand} />}
          {view !== "trending" && <input type="hidden" name="sort" value={view} />}
        </form>
      </div>

      {brands.length > 0 && (
        <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Filter by display brand">
          <Link href={href({ brand: undefined })} className="chip" data-on={!brand}>All</Link>
          {brands.map(b => (
            <Link key={b.brand} href={href({ brand: b.brand })} className="chip" data-on={brand === b.brand}>{b.brand}</Link>
          ))}
        </div>
      )}
      {tag && (
        <p className="mt-4 flex items-center gap-2 text-[15px] text-graphite">
          <span className="tag tag-signal">#{tag}</span>
          <Link href={href({ tag: undefined })} className="text-signal hover:underline">Clear</Link>
        </p>
      )}

      <div className="mt-10">
        {posts.length ? (
          <>
            {lead && <div className="mb-14"><FeaturedPost p={lead} label="Trending now" /></div>}
            <PostGrid posts={lead ? posts.slice(1) : posts} top={lead ? 0 : 3} />
            {next && <MorePosts key={href({}) + next} address={href({})} next={next} shown={posts.map(p => p.id)} />}
          </>
        ) : (
          <Empty
            title={short ? "Type a little more" : following ? (user ? "Nothing from people you follow yet" : "See work from makers you follow") : filtered ? "No matches" : "Be the first to share"}
            body={short ? "A search needs at least 2 letters." : following ? (user ? "Follow makers from their profiles and their new work shows up here." : "Sign in, follow makers you like, and their work collects here.") : filtered ? "Try another search or board." : "Publish from the editor and your screen appears here."}
            action={following && !user ? ["/login?next=/community?sort=following", "Sign in"] : following ? ["/makers", "Find makers"] : filtered ? ["/community", "Show everything"] : ["/editor", "Open the editor"]}
          />
        )}
      </div>
    </div>
  );
}

