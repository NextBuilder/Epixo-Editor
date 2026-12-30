import type { Metadata } from "next";
import Link from "@/components/link";
import { redirect } from "next/navigation";
import { LayoutGrid } from "@/components/icons";
import { ProjectGrid } from "@/components/project-grid";
import { TeamList } from "@/components/team-list";
import { Offers } from "@/components/transfer";
import { ImportButton } from "@/components/import-button";
import { listProjects, myInvites, myOffers, myTeams } from "@/lib/teams";
import { HireInbox, type HireReq } from "@/components/hire-inbox";
import { Empty } from "@/components/empty";
import { parseSocials } from "@/lib/profile";
import { StorageNote } from "@/components/storage-use";
import { usedBy } from "@/lib/storage";
import { PostGrid } from "@/components/post-card";
import { listPosts } from "@/lib/posts";
import { all, badgeSql, currentUser, env } from "@/lib/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your projects", robots: { index: false } };

type SP = Promise<{ tab?: string }>;

export default async function Dashboard({ searchParams }: { searchParams: SP }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/dashboard");
  const tab = ["published", "teams", "requests"].includes((await searchParams).tab ?? "") ? (await searchParams).tab! : "projects";
  const [projects, teams, invites, offers, posts, e, inbox, used] = await Promise.all([
    listProjects(user.id, "mine"),
    myTeams(user.id),
    myInvites(user.id),
    myOffers(user.id),
    listPosts({ owner: user.id, sort: "new", limit: 60, includeHidden: true }),
    env(),
    all<HireReq>(`SELECT h.id, h.name, h.email, h.company, h.kind, h.budget, h.timeline, h.message, h.status, h.created_at, u.handle, u.avatar, ${await badgeSql()} FROM hire_requests h JOIN users u ON u.id = h.from_user WHERE h.to_user = ? AND h.status != 'archived' ORDER BY h.created_at DESC LIMIT 100`, user.id),
    usedBy(user.id),
  ]);
  const unread = inbox.filter(r => r.status === "new").length;
  const checks: [string, boolean, string][] = [
    ["Add a photo", !!user.avatar, "/settings"],
    ["Write a headline", !!user.headline, "/settings"],
    ["Add a short bio", !!user.bio, "/settings"],
    ["List your skills", !!user.skills, "/settings"],
    ["Link your socials", Object.keys(parseSocials(user.socials)).length > 0, "/settings"],
    ["Publish a project", posts.length > 0, "/editor"],
  ];
  const todo = checks.filter(c => !c[1]);
  const pct = Math.round(((checks.length - todo.length) / checks.length) * 100);
  const C = 2 * Math.PI * 20;
  const tabs: [string, string, number][] = [["projects", "Projects", offers.length], ["teams", "Teams", invites.length], ["published", "Published", 0], ["requests", "Requests", unread]];

  return (
    <div className="wrap pt-12 sm:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="t-title">Your projects</h1>
          <p className="mt-2 text-[15px] text-mist">
            <Link href={`/u/${user.handle}`} className="text-signal hover:underline">View profile</Link>
          </p>
        </div>
        <div className="flex items-start gap-2.5">
          <ImportButton />
          <a href="/editor?new=1" className="btn btn-primary">New project</a>
        </div>
      </div>

      <StorageNote used={used} />

      {todo.length > 0 && (
        <section className="card mt-8 flex flex-wrap items-center gap-5 p-5" data-reveal>
          <svg viewBox="0 0 48 48" className="size-12 shrink-0 -rotate-90" aria-hidden>
            <circle cx="24" cy="24" r="20" fill="none" stroke="var(--color-fill-strong)" strokeWidth="5" />
            <circle cx="24" cy="24" r="20" fill="none" stroke="var(--color-signal)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(C * pct) / 100} ${C}`} />
          </svg>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Finish your profile</p>
            <p className="text-[14px] text-mist">Complete profiles get found and hired more often.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {todo.slice(0, 3).map(([t, , href]) => <Link key={t} href={href} className="chip">{t}</Link>)}
          </div>
        </section>
      )}

      <nav className="seg mt-8" aria-label="Sections" id="requests">
        {tabs.map(([k, label, n]) => (
          <Link key={k} href={k === "projects" ? "/dashboard" : `/dashboard?tab=${k}`} data-on={tab === k} aria-current={tab === k ? "page" : undefined}>
            {label}
            {n > 0 && <span className="rounded-full bg-signal px-1.5 text-[12px] font-semibold leading-5 text-white">{n}</span>}
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        {tab === "projects" && <><Offers initial={offers} /><ProjectGrid initial={projects} teams={teams} /></>}
        {tab === "teams" && <TeamList teams={teams} invites={invites} handle={user.handle} />}
        {tab === "published" && (posts.length ? <PostGrid posts={posts} own /> : <Empty icon={<LayoutGrid size={26} />} title="Nothing published yet" body="Press Publish in the editor to share a project with the community." action={["/editor", "Open the editor"]} />)}
        {tab === "requests" && <HireInbox initial={inbox} hireOpen={!!user.hire_open} />}
      </div>
    </div>
  );
}
