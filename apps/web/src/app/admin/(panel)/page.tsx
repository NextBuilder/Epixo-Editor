import Link from "@/components/link";
import { Bars } from "@/components/admin/bars";
import { ChevronRight } from "@/components/icons";
import { adminPage, overview, waiting } from "@/lib/admin";
import { copyIsOld } from "@/lib/growth";
import { now } from "@/lib/server";
import type { Today as Use } from "@/lib/usage";

const n = (x: number) => x.toLocaleString("en");

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card p-5">
      <p className="text-[14px] text-graphite">{label}</p>
      <p className="mt-1 text-[30px] font-semibold leading-tight tracking-tight">{value}</p>
      {note && <p className="mt-0.5 text-[13px] text-mist">{note}</p>}
    </div>
  );
}

function List({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section>
      <h2 className="group-title font-sans tracking-normal">{title}</h2>
      <dl className="inset-group">{rows.map(([k, v]) => <div key={k} className="row justify-between"><dt className="text-[15px]">{k}</dt><dd className="text-[15px] tabular-nums text-graphite">{v}</dd></div>)}</dl>
    </section>
  );
}

// How much of each free limit is used since midnight UTC.
function Today({ rows }: { rows: Use[] }) {
  return (
    <section id="today" className="mt-6 scroll-mt-24">
      <h2 className="group-title font-sans tracking-normal">Cloudflare free plan, today</h2>
      <ul className="inset-group">
        {rows.map(r => (
          <li key={r.label} className="row grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 py-3.5 sm:grid-cols-[1fr_auto_3rem]">
            <span className="col-start-1 row-start-1 text-[15px]">{r.label}</span>
            <span className="col-start-1 row-start-2 text-[13px] tabular-nums text-graphite sm:col-start-2 sm:row-start-1 sm:text-[15px]">{n(r.used)} of {n(r.most)}</span>
            <span className={`col-start-2 row-start-1 text-right text-[15px] font-medium sm:col-start-3 tabular-nums ${r.warn ? "text-amber" : "text-ink"}`}>{r.part}%</span>
            <span className="col-span-full row-start-3 mt-1.5 sm:row-start-2 block h-1.5 overflow-hidden rounded-full bg-fill" aria-hidden="true"><span className={`block h-full rounded-full ${r.warn ? "bg-amber" : "bg-signal"}`} style={{ width: `${Math.min(100, Math.max(r.part, r.used ? 1 : 0))}%` }} /></span>
          </li>
        ))}
      </ul>
      <p className="group-note">Starts again at midnight UTC. {busiest(rows)} Processor time is only shown by Cloudflare, under Workers &amp; Pages, epixo, Metrics.</p>
    </section>
  );
}
function busiest(rows: Use[]) {
  const top = rows.reduce((a, b) => (b.busiest > a.busiest ? b : a));
  return `The most used on one day in the last 30 days: ${top.busiest}% of ${top.label.toLowerCase()}.`;
}

export default async function Overview() {
  await adminPage();
  const [o, w] = await Promise.all([overview(), waiting()]), t = o.totals;
  const todo = [...o.today.map(u => (u.warn ? [u.warn, "#today"] : null)), o.database.warn ? [o.database.warn, "/admin/backups"] : null, o.files.warn ? [o.files.warn, "/admin/backups"] : null, copyIsOld(t.downloaded, t.backups, now()) ? [t.downloaded ? "It has been a month since you downloaded a backup. Keep a new copy outside Cloudflare" : "Download a backup and keep the copy outside Cloudflare", "/admin/backups"] : null, w?.posts ? [`${w.posts} ${w.posts === 1 ? "project is" : "projects are"} waiting for approval`, "/admin/projects?show=waiting"] : null, w?.reports ? [`${w.reports} ${w.reports === 1 ? "project has" : "projects have"} been reported`, "/admin/projects?show=reported"] : null].filter(x => x !== null);
  return (
    <>
      <h1 className="t-title">Overview</h1>
      {todo.length > 0 && (
        <ul className="inset-group mt-6">{todo.map(([text, href]) => <li key={text}><Link href={href} className="row text-[15px] hover:bg-fill"><span className="size-2 rounded-full bg-signal" />{text}<ChevronRight size={16} className="ml-auto text-mist" /></Link></li>)}</ul>
      )}
      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Tile label="People" value={n(t.users)} note={`${n(t.new_users)} new this week`} />
        <Tile label="Active this week" value={n(t.active_week)} note={`${n(t.active_month)} in 30 days`} />
        <Tile label="Community projects" value={n(t.posts)} note={`${n(t.new_posts)} new this week`} />
        <Tile label="Saved projects" value={n(t.projects)} note={`${n(t.teams)} ${t.teams === 1 ? "team" : "teams"}`} />
      </div>
      {o.today.length > 0 && <Today rows={o.today} />}
      <div className="mt-8 grid gap-3 md:grid-cols-2">
        <Bars title="Page visits" days={o.visits} unit={["visit", "visits"]} />
        <Bars title="People active each day" days={o.active} unit={["person", "people"]} peak />
        <Bars title="New accounts" days={o.people} unit={["account", "accounts"]} />
        <Bars title="Projects published" days={o.posts} unit={["project", "projects"]} />
      </div>
      <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
        <List title="Used in the last 30 days" rows={[["Editor opened", n(o.use.editor)], ["Projects saved to accounts", n(o.use.saved)], ["Published or updated", n(o.use.published)], ["Community projects opened", n(o.use.opened)], ["Requests from AI apps", n(o.use["ai-apps"])], ["Hire requests", n(t.hire)]]} />
        <List title="Community" rows={[["Views", n(t.views)], ["Likes", n(t.likes)], ["Saves", n(t.saves)], ["Remixes", n(t.remixes)], ["Comments", n(t.comments)], ["Follows", n(t.follows)], ["Pro waiting list", n(t.waitlist)]]} />
        <List title="Performance, last 30 days" rows={[["Average answer time", o.speed.ms === null ? "Not measured yet" : `${n(o.speed.ms)} ms`], ["Requests answered", n(o.speed.requests)], ["Server errors", n(o.speed.errors)], ["Browser errors", n(o.faults[0]?.total ?? 0)], ["Database", `${o.database.text}, ${o.database.part}%`], ["Files", `${o.files.text}, ${o.files.part}%`]]} />
        {o.faults.length > 0 && <List title="What broke in browsers, last 30 days" rows={o.faults.map(f => [`${f.kind} in ${f.page}, ${f.place}`, n(f.n)])} />}
        <List title="Kept out, last 30 days" rows={[["Scans and copying robots", n(o.refused.blocked)], ["Too many requests", n(o.refused.limited)]]} />
      </div>
    </>
  );
}
