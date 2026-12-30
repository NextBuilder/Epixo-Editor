import { Empty } from "@/components/empty";
import { PeopleList } from "@/components/admin/people";
import { Pager, Tabs, readQuery, type Query } from "@/components/admin/tabs";
import { PAGE, adminPage, listPeople } from "@/lib/admin";
import type { BadgeLook } from "@/lib/badges";
import { all } from "@/lib/server";

const SHOW: [string, string][] = [["", "Everyone"], ["verified", "Verified"], ["suspended", "Suspended"]];

export default async function People({ searchParams }: { searchParams: Query }) {
  await adminPage();
  const o = await readQuery(searchParams, SHOW);
  const [people, badges] = await Promise.all([listPeople(o), all<BadgeLook>("SELECT id, name, icon, color, note FROM badges ORDER BY name")]);
  return (
    <>
      <h1 className="t-title">People</h1>
      <Tabs base="/admin/people" items={SHOW} {...o} />
      {people.length ? <PeopleList key={`${o.q}|${o.show}|${o.page}`} people={people.slice(0, PAGE)} badges={badges} /> : <div className="mt-6"><Empty title="Nobody here" body={o.q ? "Try another name or handle." : "People appear here as they join."} /></div>}
      <Pager base="/admin/people" more={people.length > PAGE} {...o} />
    </>
  );
}
