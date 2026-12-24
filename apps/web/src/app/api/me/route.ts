import { z } from "zod";
import { all, badgeOf, currentUser, env, fail, first, guard, isAdmin, json, run } from "@/lib/server";
import { unseen } from "@/lib/notify";
import { deleteMedia } from "@/lib/media";
import { leaveAllTeams } from "@/lib/teams";
import { HIRE_TYPES, PLATFORMS, RESERVED_HANDLES, cleanName, cleanSkills, normalizeSocial, parseSocials, splitList, type SocialKey } from "@/lib/profile";

export async function GET() {
  const user = await currentUser();
  const e = await env();
  if (!user) return json({ user: null, ai: { enabled: false } });
  const [inbox, invites, offers, unread] = await Promise.all([
    first<{ n: number }>("SELECT COUNT(*) AS n FROM hire_requests WHERE to_user = ? AND status = 'new'", user.id).catch(() => null),
    first<{ n: number }>("SELECT COUNT(*) AS n FROM team_members WHERE user_id = ? AND joined_at IS NULL", user.id).catch(() => null),
    first<{ n: number }>("SELECT COUNT(*) AS n FROM projects WHERE to_user = ?", user.id).catch(() => null),
    unseen(user.id),
  ]);
  return json({
    user: {
      id: user.id, handle: user.handle, name: user.name, avatar: user.avatar, badge: await badgeOf(user), plan: user.plan, bio: user.bio ?? "",
      headline: user.headline, location: user.location, socials: parseSocials(user.socials), skills: splitList(user.skills),
      hire_open: !!user.hire_open, hire_types: splitList(user.hire_types), hire_rate: user.hire_rate, hire_note: user.hire_note, pinned_post: user.pinned_post,
    },
    inbox: inbox?.n ?? 0,
    invites: invites?.n ?? 0,
    offers: offers?.n ?? 0,
    unread,
    ai: { enabled: !!e.ANTHROPIC_API_KEY, credits: user.ai_credits },
  });
}

const Patch = z.object({
  name: z.string().max(60).transform(cleanName).pipe(z.string().min(1)).optional(),
  bio: z.string().trim().max(500).optional(),
  handle: z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,20}$/).optional(),
  headline: z.string().trim().max(90).optional(),
  location: z.string().trim().max(60).optional(),
  socials: z.record(z.string(), z.string().max(200)).optional(),
  skills: z.array(z.string().max(40)).max(20).optional(),
  hire_open: z.boolean().optional(),
  hire_types: z.array(z.string()).max(HIRE_TYPES.length).optional(),
  hire_rate: z.string().trim().max(60).optional(),
  hire_note: z.string().trim().max(400).optional(),
  pinned_post: z.string().max(20).nullable().optional(),
});

export async function PATCH(req: Request) {
  const g = await guard(req, { auth: true, rate: ["profile", 30, 60] });
  if (g.error) return g.error;
  const p = Patch.safeParse(await req.json().catch(() => null));
  if (!p.success) {
    const f = p.error.issues[0]?.path[0];
    return fail(f === "handle" ? "Handles use 3 to 20 lowercase letters, numbers, - or _." : "Some profile fields are too long. Shorten them and try again.");
  }
  const u = g.user!, d = p.data;
  if (d.handle && d.handle !== u.handle) {
    if (RESERVED_HANDLES.has(d.handle) && !(await isAdmin(u))) return fail("That handle is reserved.");
    if (await first("SELECT 1 FROM users WHERE handle = ?", d.handle)) return fail("That handle is taken.");
  }
  let socials = u.socials;
  if (d.socials) {
    const out: Partial<Record<SocialKey, string>> = {};
    for (const pl of PLATFORMS) {
      const raw = d.socials[pl.key];
      if (raw === undefined) continue;
      const n = normalizeSocial(pl.key, raw);
      if (n === null) return fail(`The ${pl.label} link does not look right. Use ${pl.key === "website" || pl.key === "discord" ? "a full https link" : "your username or the full link"}.`);
      if (n) out[pl.key] = n;
    }
    socials = JSON.stringify(out);
  }
  let pinned = u.pinned_post;
  if (d.pinned_post !== undefined) {
    pinned = d.pinned_post && (await first("SELECT 1 FROM posts WHERE id = ? AND owner_id = ?", d.pinned_post, u.id)) ? d.pinned_post : null;
  }
  const types = d.hire_types ? d.hire_types.filter(t => (HIRE_TYPES as readonly string[]).includes(t)).join(",") : u.hire_types;
  await run(
    "UPDATE users SET name = ?, bio = ?, handle = ?, headline = ?, location = ?, socials = ?, skills = ?, hire_open = ?, hire_types = ?, hire_rate = ?, hire_note = ?, pinned_post = ? WHERE id = ?",
    d.name ?? u.name, d.bio ?? u.bio, d.handle ?? u.handle, d.headline ?? u.headline, d.location ?? u.location, socials,
    d.skills ? cleanSkills(d.skills) : u.skills, d.hire_open === undefined ? u.hire_open : d.hire_open ? 1 : 0, types,
    d.hire_rate ?? u.hire_rate, d.hire_note ?? u.hire_note, pinned, u.id,
  );
  return json({ ok: true, handle: d.handle ?? u.handle });
}

const Remove = z.object({ confirm: z.string().max(40) });

// Deletes the account and everything in it: projects, posts and their images, comments, likes, follows and connections.
export async function DELETE(req: Request) {
  const g = await guard(req, { auth: true, rate: ["delete-account", 3, 3600] });
  if (g.error) return g.error;
  const u = g.user!;
  const b = Remove.safeParse(await req.json().catch(() => null));
  if (!b.success || b.data.confirm.trim().toLowerCase() !== u.handle) return fail("Type your handle to confirm.");
  await leaveAllTeams(u.id);
  const posts = await all<{ images: string }>("SELECT images FROM posts WHERE owner_id = ?", u.id);
  for (const p of posts) for (const k of JSON.parse(p.images) as string[]) await deleteMedia(k).catch(() => {});
  if (u.avatar?.startsWith("/api/media/avatars/")) await deleteMedia(u.avatar.slice("/api/media/".length)).catch(() => {});
  await run("DELETE FROM ai_usage WHERE user_id = ?", u.id).catch(() => {});
  await run("DELETE FROM users WHERE id = ?", u.id);
  return json({ ok: true });
}
