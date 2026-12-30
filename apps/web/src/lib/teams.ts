import { z } from "zod";
import { cleanName } from "@/lib/profile";
import { all, batch, badgeSql, first, newId } from "@/lib/server";
import { canEdit, type Role } from "@/lib/roles";
import { withinStorage } from "@/lib/storage";
import type { Badge } from "@/components/tick";

export { canEdit, type Role };
export const RoleName = z.enum(["owner", "editor", "viewer"]);
export const TeamName = z.object({ name: z.string().max(80).transform(cleanName).pipe(z.string().min(2).max(40)) });
export const LIMITS = { projects: 500, teams: 10, members: 50, parts: 200, transfers: 20 };
export const Handle = z.string().trim().toLowerCase().transform(s => s.replace(/^@/, "")).pipe(z.string().regex(/^[a-z0-9_-]{1,40}$/));

export type Team = { id: string; name: string; role: Role; members: number; projects: number };
export type Invite = { id: string; name: string; role: Role; by: string | null };
export type Member = { handle: string; name: string; avatar: string | null; badge: Badge; role: Role; joined_at: number | null; you: number };
export type PartRow = { id: string; name: string; w: number; h: number; team_id: string | null; team: string | null; by: string; can_delete: number };

// What someone may do with a project: everything with their own, and what their team role allows with a shared one.
export function projectAccess(id: string, userId: string) {
  return first<{ owner_id: string; team_id: string | null; rev: number; role: Role | null }>(
    "SELECT p.owner_id, p.team_id, p.rev, CASE WHEN p.owner_id = ?2 THEN 'owner' ELSE m.role END AS role FROM projects p LEFT JOIN team_members m ON m.team_id = p.team_id AND m.user_id = ?2 AND m.joined_at IS NOT NULL WHERE p.id = ?1",
    id, userId,
  );
}

// Someone's role in a team, or null for people who are not in it. An invitation is not a role yet.
export async function teamRole(teamId: string, userId: string): Promise<Role | null> {
  return (await first<{ role: Role }>("SELECT role FROM team_members WHERE team_id = ? AND user_id = ? AND joined_at IS NOT NULL", teamId, userId))?.role ?? null;
}

export function myTeams(userId: string) {
  return all<Team>(
    "SELECT t.id, t.name, m.role, (SELECT COUNT(*) FROM team_members x WHERE x.team_id = t.id AND x.joined_at IS NOT NULL) AS members, (SELECT COUNT(*) FROM projects p WHERE p.team_id = t.id) AS projects FROM team_members m JOIN teams t ON t.id = m.team_id WHERE m.user_id = ? AND m.joined_at IS NOT NULL ORDER BY t.name COLLATE NOCASE",
    userId,
  );
}

export function myInvites(userId: string) {
  return all<Invite>("SELECT t.id, t.name, m.role, u.name AS by FROM team_members m JOIN teams t ON t.id = m.team_id LEFT JOIN users u ON u.id = m.invited_by WHERE m.user_id = ? AND m.joined_at IS NULL ORDER BY m.created_at DESC LIMIT 50", userId);
}

export async function teamMembers(teamId: string, userId: string) {
  return all<Member>(
    `SELECT u.handle, u.name, u.avatar, ${await badgeSql()}, m.role, m.joined_at, m.user_id = ?2 AS you FROM team_members m JOIN users u ON u.id = m.user_id WHERE m.team_id = ?1 ORDER BY m.joined_at IS NULL, m.role != 'owner', u.name COLLATE NOCASE`,
    teamId, userId,
  );
}

// Every part someone can use: their own, and those of the teams they are in.
export function listParts(userId: string, teamId: string | null = null) {
  return all<PartRow>(
    `SELECT pt.id, pt.name, pt.w, pt.h, pt.team_id, t.name AS team, u.name AS by, pt.owner_id = ?1 OR IFNULL(m.role, '') = 'owner' AS can_delete
     FROM parts pt JOIN users u ON u.id = pt.owner_id LEFT JOIN teams t ON t.id = pt.team_id LEFT JOIN team_members m ON m.team_id = pt.team_id AND m.user_id = ?1 AND m.joined_at IS NOT NULL
     WHERE ${teamId ? "pt.team_id = ?2 AND m.role IS NOT NULL" : "(pt.owner_id = ?1 AND pt.team_id IS NULL) OR m.role IS NOT NULL"} ORDER BY t.name IS NOT NULL, t.name COLLATE NOCASE, pt.created_at DESC LIMIT 500`,
    ...(teamId ? [userId, teamId] : [userId]),
  );
}

export const lastOwner = async (teamId: string, userId: string) =>
  !(await first("SELECT 1 FROM team_members WHERE team_id = ? AND user_id != ? AND role = 'owner' AND joined_at IS NOT NULL", teamId, userId));

const heirOf = (teamId: string, userId: string) =>
  first<{ user_id: string }>("SELECT user_id FROM team_members WHERE team_id = ? AND user_id != ? AND joined_at IS NOT NULL ORDER BY role = 'owner' DESC, role = 'editor' DESC, joined_at LIMIT 1", teamId, userId);

// Takes someone out of a team without anyone losing work: what they shared stays with the team, and they keep their own copy.
// Answers false, and changes nothing, when the person who takes the work over has no storage left for it. Only someone
// deleting their account is never held back by that.
export async function removeMember(teamId: string, userId: string, keepCopies = true) {
  const heir = await heirOf(teamId, userId);
  const tail = newId(8), mine = "team_id = ?1 AND owner_id = ?2", copyId = "substr(id, 1, 24) || ?3";
  const shared = `SELECT id FROM projects WHERE ${mine}`;
  const steps: [string, ...unknown[]][] = [
    ...(heir && keepCopies ? [
      [`INSERT OR IGNORE INTO projects (id, owner_id, name, board_id, board_label, w, h, screens, json, created_at, updated_at) SELECT ${copyId}, owner_id, name, board_id, board_label, w, h, screens, json, created_at, updated_at FROM projects WHERE ${mine}`, teamId, userId, tail],
      [`INSERT OR IGNORE INTO parts (id, owner_id, name, w, h, json, created_at) SELECT ${copyId}, owner_id, name, w, h, json, created_at FROM parts WHERE ${mine}`, teamId, userId, tail],
      // A published post stays with its author, so it follows the author's copy.
      [`UPDATE OR IGNORE posts SET project_id = substr(project_id, 1, 24) || ?3 WHERE project_id IN (${shared})`, teamId, userId, tail],
    ] as [string, ...unknown[]][] : []),
    ...(heir ? [
      [`UPDATE posts SET project_id = NULL WHERE project_id IN (${shared})`, teamId, userId],
      [`UPDATE projects SET owner_id = ?3, to_user = NULL, folder = '', link = NULL WHERE ${mine}`, teamId, userId, heir.user_id],
      [`UPDATE parts SET owner_id = ?3 WHERE ${mine}`, teamId, userId, heir.user_id],
    ] as [string, ...unknown[]][] : []),
    ["DELETE FROM team_members WHERE team_id = ? AND user_id = ?", teamId, userId],
  ];
  if (!heir || !keepCopies) await batch(steps);
  else if (!(await withinStorage(heir.user_id, steps))) return false;
  return heir?.user_id ?? null;
}

// Before an account is deleted: hand its shared work to each team, so nobody else loses a project.
export async function leaveAllTeams(userId: string) {
  for (const t of await myTeams(userId)) {
    const alone = t.role === "owner" && (await lastOwner(t.id, userId));
    const heir = await removeMember(t.id, userId, false);
    if (!heir) await batch([["DELETE FROM teams WHERE id = ?", t.id]]);
    else if (alone) await batch([["UPDATE team_members SET role = 'owner' WHERE team_id = ? AND user_id = ?", t.id, heir]]);
  }
}

export type ProjectRow = { id: string; name: string; board_label: string | null; w: number; h: number; screens: number; updated_at: number; post_id: string | null; team_id: string | null; team: string | null; by: string; role: Role; mine: number; to: string | null; folder: string; link: string | null };
export type Offer = { id: string; name: string; board_label: string | null; w: number; h: number; by: string; handle: string };

// Projects other people want to hand over. Nothing changes until this person accepts.
export function myOffers(userId: string) {
  return all<Offer>("SELECT p.id, p.name, p.board_label, p.w, p.h, u.name AS by, u.handle FROM projects p JOIN users u ON u.id = p.owner_id WHERE p.to_user = ? ORDER BY p.name COLLATE NOCASE LIMIT 50", userId);
}

// Projects someone can open: "mine" for the ones they made, "all" to add those of their teams, or one team's.
export function listProjects(userId: string, which: "mine" | "all" | { team: string }) {
  // Their own and those of their teams are looked up one after the other: with OR, the database would read everyone's projects.
  const theirs = "p.id IN (SELECT id FROM projects WHERE owner_id = ?1 UNION SELECT s.id FROM team_members t JOIN projects s ON s.team_id = t.team_id WHERE t.user_id = ?1 AND t.joined_at IS NOT NULL)";
  const where = which === "mine" ? "p.owner_id = ?1" : which === "all" ? theirs : "p.team_id = ?2 AND m.role IS NOT NULL";
  return all<ProjectRow>(
    `SELECT p.id, p.name, p.board_label, p.w, p.h, p.screens, p.updated_at, po.id AS post_id, p.team_id, t.name AS team, u.name AS by, CASE WHEN p.owner_id = ?1 THEN 'owner' ELSE m.role END AS role, p.owner_id = ?1 AS mine, CASE WHEN p.owner_id = ?1 THEN (SELECT handle FROM users WHERE id = p.to_user) END AS "to", CASE WHEN p.owner_id = ?1 THEN p.folder ELSE '' END AS folder, CASE WHEN p.owner_id = ?1 THEN p.link END AS link
     FROM projects p JOIN users u ON u.id = p.owner_id LEFT JOIN posts po ON po.project_id = p.id LEFT JOIN teams t ON t.id = p.team_id LEFT JOIN team_members m ON m.team_id = p.team_id AND m.user_id = ?1 AND m.joined_at IS NOT NULL
     WHERE ${where} ORDER BY p.updated_at DESC LIMIT 500`,
    ...(typeof which === "string" ? [userId] : [userId, which.team]),
  );
}
