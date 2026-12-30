import { batch, fail, first } from "./server";

// What one account may keep: projects, their versions, library parts and published projects with their pictures.
export const STORAGE = 100 * 1024 * 1024;

// What it is used for, to help someone decide what to delete.
export async function storageOf(userId: string) {
  const r = await first<{ used: number; projects: number; versions: number; library: number; published: number }>(
    `SELECT used, (SELECT IFNULL(SUM(octet_length(json)), 0) FROM projects WHERE owner_id = ?1) AS projects,
     (SELECT IFNULL(SUM(v.size), 0) FROM versions v JOIN projects p ON p.id = v.project_id WHERE p.owner_id = ?1) AS versions,
     (SELECT IFNULL(SUM(octet_length(json)), 0) FROM parts WHERE owner_id = ?1) AS library,
     (SELECT IFNULL(SUM(size), 0) FROM posts WHERE owner_id = ?1) AS published FROM users WHERE id = ?1`, userId);
  return { limit: STORAGE, ...(r ?? { used: 0, projects: 0, versions: 0, library: 0, published: 0 }) };
}

type Step = [sql: string, ...args: unknown[]];

export const usedBy = async (userId: string) => (await first<{ used: number }>("SELECT used FROM users WHERE id = ?", userId))?.used ?? 0;

// Makes changes that keep more in someone's account. When that is over the limit, all of them are undone and the answer is
// null. The last step runs together with the changes, so saves sent at the same moment cannot slip past. SQLite has no
// plain way to give up inside a list of steps, so it is asked to read text that is not JSON.
export async function withinStorage(owner: string, steps: Step[]) {
  const attempt = (most: number) => batch([...steps, ["SELECT json(CASE WHEN used > ?2 THEN 'storage is full' ELSE '1' END) AS ok, used FROM users WHERE id = ?1", owner, most]]);
  const full = (e: unknown) => /malformed JSON/i.test(String((e as Error)?.message));
  try {
    return await attempt(STORAGE);
  } catch (e) {
    if (!full(e)) throw e;
  }
  // Someone already over the limit can still make things smaller.
  const used = await usedBy(owner);
  if (used <= STORAGE) return null;
  try {
    return await attempt(used);
  } catch (e) {
    if (full(e)) return null;
    throw e;
  }
}

// How full the account is in percent once that is worth saying, for the answer to a save.
export const WARN_AT = 80;
export function nearly(done: D1Result[]) {
  const part = Math.floor((((done.at(-1)?.results[0] as { used?: number })?.used ?? 0) / STORAGE) * 100);
  return part >= WARN_AT ? { nearly: part } : {};
}

// What people read when there is no room. 507 is "insufficient storage": the editor keeps the work in the browser.
export const FULL = "Your account is full. Delete projects, versions, library parts or published projects you no longer need.";
export const fullFor = (mine: boolean) => fail(mine ? FULL : "The person who made this project has no storage left, so it cannot be saved for now.", 507);
