import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/link";
import { Clock, LayoutGrid, MapPin, Wallet } from "@/components/icons";
import { FeaturedPost, PostCard } from "@/components/post-card";
import { Work } from "@/components/profile/work";
import { screenKinds } from "@/lib/data";
import { Tick } from "@/components/tick";
import { Avatar, tone } from "@/components/avatar";
import { Empty } from "@/components/empty";
import { ShareButton } from "@/components/post-actions";
import { FollowButton } from "@/components/profile/follow-button";
import { HireButton } from "@/components/profile/hire-sheet";
import { allows } from "@/lib/access";
import { MakerBadge } from "@/components/maker-badge";
import type { BadgeLook } from "@/lib/badges";
import { BrandMark } from "@/components/brand";
import { SocialLinks } from "@/components/profile/social-links";
import { shortCount } from "@/lib/format";
import { getMaker } from "@/lib/makers";
import { listPosts } from "@/lib/posts";
import { all, currentUser, first, staffOf } from "@/lib/server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = await getMaker((await params).handle);
  if (!m) return { title: "Maker not found" };
  const desc = m.headline || m.bio || `LVGL projects by ${m.name} on Epixo.`;
  return { title: `${m.name} (@${m.handle})`, description: desc.slice(0, 160), openGraph: { title: `${m.name} on Epixo`, description: desc.slice(0, 160) } };
}

export default async function ProfilePage({ params }: Props) {
  const m = await getMaker((await params).handle);
  if (!m) notFound();
  const [posts, me] = await Promise.all([listPosts({ owner: m.id, sort: "new", limit: 120 }), currentUser().catch(() => null)]);
  const isMe = me?.id === m.id, staff = await staffOf(me);
  const badges = await all<BadgeLook>("SELECT b.id, b.name, b.icon, b.color, b.note FROM user_badges x JOIN badges b ON b.id = x.badge_id WHERE x.user_id = ? ORDER BY x.created_at, b.name", m.id).catch(() => []);
  const following = me && !isMe ? !!(await first("SELECT 1 FROM follows WHERE follower_id = ? AND followee_id = ?", me.id, m.id).catch(() => null)) : false;
  const pinned = posts.find(p => p.id === m.pinned_post) ?? null;
  const rest = posts.filter(p => p.id !== pinned?.id);
  const [a, b] = tone(m.name);
  const about = !!m.bio || m.skills.length > 0;
  const firstName = m.name.split(" ")[0];
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: { "@type": "Person", name: m.name, alternateName: "@" + m.handle, description: m.headline || m.bio || undefined, homeLocation: m.location || undefined, knowsAbout: m.skills, sameAs: Object.values(m.socials) },
  };
  // Only what there is to show. A new profile has no row of zeros.
  const stats = ([["Followers", m.followers], ["Following", m.following], ["Likes", m.likes]] as [string, number][]).filter(([, n]) => n > 0);

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[300px] opacity-[0.16]" style={{ background: `radial-gradient(50% 80% at 30% 0%, ${a}, transparent 70%), radial-gradient(50% 80% at 70% 0%, ${b}, transparent 70%)` }} />
        <div className="wrap relative pt-14 text-center">
          <div className="scale-in mx-auto w-fit rounded-full p-1 ring-1 ring-line">
            <Avatar src={m.avatar} name={m.name} size={96} />
          </div>
          <div className="stagger" style={{ "--d": "120ms" } as React.CSSProperties}>
            <h1 className="t-name mt-4">{m.name}<Tick kind={m.badge} size={19} /></h1>
            <p className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[15px] text-mist">
              <span>@{m.handle}</span>
              {m.location && <span className="flex items-center gap-1"><MapPin size={14} />{m.location}</span>}
            </p>
            {m.headline && <p className="mx-auto mt-3 max-w-lg text-[17px] text-graphite">{m.headline}</p>}
            {badges.length > 0 && <div className="mt-4 flex flex-wrap justify-center gap-2">{badges.map(b => <MakerBadge key={b.id} badge={b} />)}</div>}
            {stats.length > 0 && (
              <dl className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1 text-[15px]">
                {stats.map(([k, n]) => (
                  <div key={k} className="flex flex-row-reverse gap-1.5">
                    <dt className="text-mist">{n === 1 && k !== "Following" ? k.slice(0, -1) : k}</dt>
                    <dd className="font-semibold">{shortCount(n)}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {isMe ? (
                <>
                  <Link href="/settings" className="btn btn-quiet btn-sm">Edit profile</Link>
                  <ShareButton title={`${m.name} on Epixo`} className="btn-sm" />
                </>
              ) : (
                <>
                  {m.hire_open && <HireButton handle={m.handle} name={m.name} types={m.hire_types} signedIn={!!me} />}
                  <FollowButton handle={m.handle} following={following} followers={m.followers} signedIn={!!me} small />
                  <ShareButton title={`${m.name} on Epixo`} className="btn-sm" />
                  {(allows(staff, "badges") || allows(staff, "people")) && <Link href={`/admin/people?q=${m.handle}`} className="btn btn-quiet btn-sm">Manage</Link>}
                </>
              )}
            </div>
            <div className="mt-6"><SocialLinks socials={m.socials} /></div>
          </div>
        </div>
      </section>

      <div className="wrap mt-14 space-y-16">
        {(about || m.hire_open) && (
          <div className={`grid items-start gap-5 ${about && m.hire_open ? "lg:grid-cols-2" : ""}`}>
            {about && (
              <section className="card h-full p-7" data-reveal>
                <h2 className="text-[21px]">About</h2>
                {m.bio && <p className="mt-2 max-w-[68ch] whitespace-pre-wrap text-[17px] leading-relaxed text-graphite">{m.bio}</p>}
                {m.skills.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {m.skills.map(s => <Link key={s} href={`/makers?skill=${encodeURIComponent(s)}`} className="chip">{s}</Link>)}
                  </div>
                )}
              </section>
            )}
            {m.hire_open && (
              <section id="hire" className="card h-full scroll-mt-24 p-7" data-reveal>
                <p className="flex items-center gap-2 text-[14px] font-medium text-live"><span className="size-2 rounded-full bg-live" />Available for work</p>
                <h2 className="mt-1.5 text-[21px]">Work with {firstName}</h2>
                {m.hire_note && <p className="mt-2 whitespace-pre-wrap text-[17px] text-graphite">{m.hire_note}</p>}
                {(m.hire_types.length > 0 || m.hire_rate) && (
                  <ul className="mt-4 space-y-2 text-[15px]">
                    {m.hire_types.length > 0 && <li className="flex gap-2"><Clock size={17} className="mt-0.5 shrink-0 text-mist" />{m.hire_types.join(", ")}</li>}
                    {m.hire_rate && <li className="flex gap-2"><Wallet size={17} className="mt-0.5 shrink-0 text-mist" />{m.hire_rate}</li>}
                  </ul>
                )}
                {!isMe && <div className="mt-6"><HireButton handle={m.handle} name={m.name} types={m.hire_types} signedIn={!!me} full label="Send a request" /></div>}
              </section>
            )}
          </div>
        )}

        <section>
          {posts.length > 0 ? (
            <>
              <h2 className="t-title text-center">Projects</h2>
              {pinned && <div className="mt-8"><FeaturedPost p={pinned} label="Pinned" own /></div>}
              {rest.length > 0 && <Work items={rest.map((p, i) => ({ id: p.id, kinds: screenKinds(p), card: <PostCard p={p} i={i} own /> }))} />}
            </>
          ) : (
            <Empty icon={<LayoutGrid size={26} />} title={isMe ? "Your work will live here" : "No projects yet"} body={isMe ? "Publish from the editor and it appears on your profile." : `${firstName} has not published anything yet.`} action={isMe ? ["/editor", "Open the editor"] : undefined} />
          )}
        </section>

        {isMe && (Object.keys(m.socials).length === 0 || !m.hire_open) && (
          <div className="grid gap-5 sm:grid-cols-2">
            {Object.keys(m.socials).length === 0 && (
              <Link href="/settings#links" className="card card-hover p-7">
                <span className="flex gap-2">{(["github", "youtube", "linkedin"] as const).map(k => <BrandMark key={k} k={k} size={28} />)}</span>
                <span className="mt-4 block text-[17px] font-semibold">Add your social links</span>
                <span className="mt-0.5 block text-[15px] text-graphite">Show people where else to find you.</span>
              </Link>
            )}
            {!m.hire_open && (
              <Link href="/settings#hire" className="card card-hover flex flex-col justify-end p-7">
                <span className="block text-[17px] font-semibold">Let people hire you</span>
                <span className="mt-0.5 block text-[15px] text-graphite">Turn on Available for work to get project requests.</span>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
