import { removeMedia, toRemove } from "./media";
import { all, batch, run, type User } from "./server";
import { leaveAllTeams } from "./teams";

const files = (images: string) => (JSON.parse(images) as string[]).filter(k => !k.startsWith("/"));

export async function deletePost(id: string, images: string) {
  const keys = files(images);
  await batch([["DELETE FROM reports WHERE post_id = ?", id], ["DELETE FROM posts WHERE id = ?", id], toRemove(keys)]);
  await removeMedia(keys);
}

// Removes an account and everything in it: projects, posts and their images, comments, likes, follows, connections and reports.
export async function deleteAccount(u: { id: string; avatar: string | null }) {
  await leaveAllTeams(u.id);
  const posts = await all<{ images: string }>("SELECT images FROM posts WHERE owner_id = ?", u.id);
  const keys = posts.flatMap(p => files(p.images));
  if (u.avatar?.startsWith("/api/media/avatars/")) keys.push(u.avatar.slice("/api/media/".length));
  await run("DELETE FROM ai_usage WHERE user_id = ?", u.id).catch(() => {});
  await batch([
    ["DELETE FROM reports WHERE user_id = ?1 OR post_id IN (SELECT id FROM posts WHERE owner_id = ?1)", u.id],
    ["DELETE FROM users WHERE id = ?", u.id],
    toRemove(keys),
  ]);
  await removeMedia(keys);
}

// Everything Epixo keeps about someone. Earlier versions are listed without their designs, which can be hundreds of megabytes.
export async function everythingOf(u: User) {
  const [projects, versions, posts, comments, likes, saves, following, received, sent, connections, library, teams, notifications, reports, sessions, days] = await Promise.all([
    all<{ json: string }>("SELECT id, name, json, created_at, updated_at FROM projects WHERE owner_id = ?", u.id),
    all("SELECT v.project_id, v.name, v.at, v.screens FROM versions v JOIN projects p ON p.id = v.project_id WHERE p.owner_id = ? ORDER BY v.at", u.id),
    all("SELECT id, title, description, tags, board_label, likes, remixes, views, comments, created_at FROM posts WHERE owner_id = ?", u.id),
    all("SELECT post_id, body, created_at FROM comments WHERE user_id = ?", u.id),
    all("SELECT post_id, created_at FROM likes WHERE user_id = ?", u.id),
    all("SELECT post_id, created_at FROM saves WHERE user_id = ?", u.id),
    all("SELECT u.handle, f.created_at FROM follows f JOIN users u ON u.id = f.followee_id WHERE f.follower_id = ?", u.id),
    all("SELECT name, email, company, kind, budget, timeline, message, status, created_at FROM hire_requests WHERE to_user = ?", u.id),
    all("SELECT name, email, company, kind, budget, timeline, message, created_at FROM hire_requests WHERE from_user = ?", u.id),
    all("SELECT label, client, created_at, last_used_at FROM ai_connections WHERE user_id = ?", u.id),
    all<{ json: string }>("SELECT id, name, json, created_at FROM parts WHERE owner_id = ?", u.id),
    all("SELECT t.name, m.role, m.joined_at FROM team_members m JOIN teams t ON t.id = m.team_id WHERE m.user_id = ?", u.id),
    all("SELECT kind, post_id, body, created_at FROM notifications WHERE user_id = ?", u.id),
    all("SELECT post_id, reason, created_at FROM reports WHERE user_id = ?", u.id),
    all("SELECT agent AS browser, place, created_at, seen_at FROM sessions WHERE user_id = ?", u.id),
    all<{ day: string }>("SELECT day FROM active_days WHERE user_id = ?", u.id),
  ]);
  const { id: _id, session: _session, checked_at: _checked, signed_in_at: _signedIn, owner: _owner, ...profile } = u;
  const opened = (rows: { json: string }[]) => rows.map(r => ({ ...r, json: JSON.parse(r.json) }));
  return {
    exported_at: new Date().toISOString(),
    profile, projects: opened(projects), versions, posts, comments, likes, saves, following,
    hire_requests_received: received, hire_requests_sent: sent, ai_connections: connections, teams, library: opened(library), notifications, reports, sign_ins: sessions, active_days: days.map(d => d.day),
  };
}
