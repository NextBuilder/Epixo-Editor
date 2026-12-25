import { Empty } from "@/components/empty";
import { ProjectList } from "@/components/admin/projects";
import { Pager, Tabs, readQuery, type Query } from "@/components/admin/tabs";
import { PAGE, adminPage, listAdminPosts } from "@/lib/admin";

const SHOW: [string, string][] = [["", "All"], ["waiting", "Waiting"], ["reported", "Reported"], ["featured", "Featured"], ["hidden", "Hidden"]];
const NONE: Record<string, string> = { waiting: "Projects wait here when approval is on in Settings.", reported: "Nothing has been reported.", featured: "Featured projects come first in the community.", hidden: "Nothing is hidden." };

export default async function Projects({ searchParams }: { searchParams: Query }) {
  await adminPage("projects");
  const o = await readQuery(searchParams, SHOW), posts = await listAdminPosts(o);
  return (
    <>
      <h1 className="t-title">Projects</h1>
      <Tabs base="/admin/projects" items={SHOW} {...o} />
      {posts.length ? <ProjectList key={`${o.q}|${o.show}|${o.page}`} posts={posts.slice(0, PAGE)} /> : <div className="mt-6"><Empty title="Nothing here" body={o.q ? "Try another title or handle." : (NONE[o.show] ?? "Published projects appear here.")} /></div>}
      <Pager base="/admin/projects" more={posts.length > PAGE} {...o} />
    </>
  );
}
