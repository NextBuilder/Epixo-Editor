import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound, redirect } from "next/navigation";
import { AddProject } from "@/components/add-project";
import { Empty } from "@/components/empty";
import { ChevronLeft, LayoutGrid } from "@/components/icons";
import { PartGrid } from "@/components/part-grid";
import { ProjectGrid } from "@/components/project-grid";
import { TeamPeople } from "@/components/team-people";
import { currentUser, first } from "@/lib/server";
import { canEdit, listParts, listProjects, teamMembers, teamRole } from "@/lib/teams";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Team", robots: { index: false } };

export default async function TeamPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ id }, { tab: asked }] = await Promise.all([params, searchParams]);
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/teams/${id}`)}`);
  const [role, team] = await Promise.all([teamRole(id, user.id), first<{ name: string }>("SELECT name FROM teams WHERE id = ?", id)]);
  if (!role || !team) notFound();
  const tab = asked === "people" || asked === "library" ? asked : "projects";
  const [projects, parts, people, mine] = await Promise.all([listProjects(user.id, { team: id }), listParts(user.id, id), teamMembers(id, user.id), listProjects(user.id, "mine")]);
  const tabs: [string, string, number][] = [["projects", "Projects", projects.length], ["library", "Library", parts.length], ["people", "People", people.length]];
  const free = canEdit(role) ? mine.filter(p => !p.team_id).map(p => ({ id: p.id, name: p.name })) : [];

  return (
    <div className="wrap pt-12 sm:pt-16">
      <Link href="/dashboard?tab=teams" className="-ml-1 inline-flex items-center gap-1 text-[15px] text-signal"><ChevronLeft size={15} strokeWidth={2.4} />Teams</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-5">
        <h1 className="t-display min-w-0 break-words">{team.name}</h1>
        {tab === "projects" && free.length > 0 && <AddProject team={id} mine={free} />}
      </div>
      <nav className="seg mt-8" aria-label="Sections">
        {tabs.map(([k, label, n]) => (
          <Link key={k} href={k === "projects" ? `/teams/${id}` : `/teams/${id}?tab=${k}`} data-on={tab === k} aria-current={tab === k ? "page" : undefined}>
            {label}
            {n > 0 && <span className="rounded-full bg-fill px-1.5 text-[12px] font-semibold leading-5 text-graphite">{n}</span>}
          </Link>
        ))}
      </nav>
      <div className="mt-8">
        {tab === "projects" && (projects.length ? <ProjectGrid initial={projects} teams={[]} team={{ id, name: team.name, role }} /> : <Empty icon={<LayoutGrid size={26} />} title="No projects here yet" body={canEdit(role) ? "Share a project and everyone in the team can open it." : "Projects show up here when someone shares one."} />)}
        {tab === "library" && (parts.length ? <PartGrid initial={parts} /> : <Empty icon={<LayoutGrid size={26} />} title="The library is empty" body="In the editor, right-click any widgets and choose Save to library." />)}
        {tab === "people" && <TeamPeople id={id} name={team.name} role={role} initial={people} />}
      </div>
    </div>
  );
}
