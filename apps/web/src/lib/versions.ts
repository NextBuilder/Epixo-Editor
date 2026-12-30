import { newId } from "./server";
import { STORAGE } from "./storage";

export const NAMED = 30;
const GAP = 600, AUTO = 20, ROOM = 6_000_000;
type Step = [sql: string, ...args: unknown[]];
export type VersionRow = { id: string; at: number; name: string; screens: number; by: string | null };

// Steps to run in the same batch as a save. The state about to be replaced is kept when the last one kept is over ten
// minutes old and the account has room for both, or always with "force". The oldest unnamed ones make room for new ones.
export function keepBefore(id: string, rev: number, now: number, bytes: number, force = false): Step {
  return ["INSERT INTO versions (id, project_id, at, saved_by, screens, size, json) SELECT ?2, p.id, p.updated_at, p.saved_by, p.screens, octet_length(p.json), p.json FROM projects p WHERE p.id = ?1 AND p.rev = ?3 AND NOT EXISTS (SELECT 1 FROM versions v WHERE v.project_id = ?1 AND v.at >= CASE WHEN ?4 THEN p.updated_at ELSE ?5 END) AND (?4 OR (SELECT used FROM users WHERE id = p.owner_id) + ?6 <= ?7)",
    id, newId(), rev, force ? 1 : 0, now - GAP, bytes, STORAGE];
}
export function makeRoom(id: string): Step {
  return [`DELETE FROM versions WHERE project_id = ?1 AND name = '' AND id NOT IN (SELECT id FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY at DESC, id) AS n, SUM(size) OVER (ORDER BY at DESC, id) AS room FROM versions WHERE project_id = ?1 AND name = '') WHERE n <= ${AUTO} AND room <= ${ROOM})`, id];
}
