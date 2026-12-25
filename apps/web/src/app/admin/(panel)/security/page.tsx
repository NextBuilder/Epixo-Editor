import { MySecurity, Sessions, type SessionRow } from "@/components/admin/security";
import { adminPage, twoFactorOf } from "@/lib/admin";
import { all, now } from "@/lib/server";
import { timeAgo } from "@/lib/format";

const EVENTS: Record<string, [label: string, strong: boolean]> = {
  refused: ["Tried to open the dashboard without access", true], "wrong-code": ["Wrong two-factor code", true], locked: ["Two-factor locked after too many tries", true], "recovery-code": ["Signed in with a recovery code", true],
  suspended: ["Suspended account tried to sign in", true], "admin-sign-in": ["Admin signed in", false], "too-many": ["Too many requests", false], "cross-site": ["Request from another site refused", false], "bad-key": ["AI connection with a wrong key", false],
};

export default async function Security() {
  const { user, staff } = await adminPage("any");
  const row = await twoFactorOf(user.id), left = row ? (JSON.parse(row.codes) as string[]).length : 0;
  const sessions = await all<SessionRow>(
    `SELECT substr(s.id, 1, 16) AS id, s.id = ?1 AS here, u.handle, u.name, s.agent, s.place, s.created_at, s.seen_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.expires_at > ?2 AND (u.id = ?3 ${staff.owner ? "OR u.id IN (SELECT user_id FROM admins)" : ""}) ORDER BY here DESC, s.seen_at DESC LIMIT 50`,
    user.session, now(), user.id);
  const [events, sums] = staff.owner
    ? await Promise.all([
        all<{ id: number; at: number; kind: string; who: string; place: string; detail: string }>("SELECT id, at, kind, who, place, detail FROM security_events ORDER BY id DESC LIMIT 60"),
        all<{ kind: string; n: number }>("SELECT kind, COUNT(*) AS n FROM security_events WHERE at > ? GROUP BY kind", now() - 604800),
      ])
    : [[], []];
  const strong = sums.filter(s => EVENTS[s.kind]?.[1]).reduce((n, s) => n + s.n, 0);
  return (
    <>
      <h1 className="t-title">Security</h1>
      <MySecurity left={left} />
      <Sessions list={sessions} owner={staff.owner} />
      {staff.owner && (
        <section className="mt-8">
          <h2 className="group-title flex justify-between font-sans tracking-normal"><span>Security events</span><span className={strong ? "text-amber" : ""}>{strong ? `${strong} worth a look this week` : "Nothing unusual this week"}</span></h2>
          <ul className="inset-group">
            {events.map(e => (
              <li key={e.id} className="flex items-start gap-3 px-4 py-3">
                <span className={`mt-[7px] size-2 shrink-0 rounded-full ${EVENTS[e.kind]?.[1] ? "bg-amber" : "bg-line-strong"}`} />
                <span className="min-w-0 flex-1"><span className="block text-[15px]">{EVENTS[e.kind]?.[0] ?? e.kind}</span><span className="block truncate text-[13px] text-mist">{[e.who && `@${e.who}`, e.place, e.detail].filter(Boolean).join(", ")}</span></span>
                <time className="shrink-0 text-[13px] text-mist" dateTime={new Date(e.at * 1000).toISOString()}>{timeAgo(e.at)}</time>
              </li>
            ))}
            {!events.length && <li className="row text-[15px] text-mist">Refused sign-ins, wrong codes and blocked requests show up here.</li>}
          </ul>
          <p className="group-note">Kept for 90 days, with only the country and the first part of the address.</p>
        </section>
      )}
    </>
  );
}
