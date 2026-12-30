import type { Badge } from "@/components/tick";
import { all, badgeSql, first } from "./server";
import { cleanWords, findWords, tooShort } from "./words";
import { parseSocials, splitList, type SocialKey } from "./profile";

export type Maker = {
  id: string;
  handle: string;
  name: string;
  avatar: string | null;
  badge: Badge;
  bio: string | null;
  headline: string;
  location: string;
  socials: Partial<Record<SocialKey, string>>;
  skills: string[];
  hire_open: boolean;
  hire_types: string[];
  hire_rate: string;
  hire_note: string;
  pinned_post: string | null;
  created_at: number;
  posts: number;
  likes: number;
  remixes: number;
  followers: number;
  following: number;
};

type Row = Omit<Maker, "socials" | "skills" | "hire_open" | "hire_types"> & { socials: string; skills: string; hire_open: number; hire_types: string };

const select = async (from = "users u", follows = true) => `SELECT ${await badgeSql()}, u.id, u.handle, u.name, u.avatar, u.bio, u.headline, u.location, u.socials, u.skills, u.hire_open, u.hire_types, u.hire_rate, u.hire_note, u.pinned_post, u.created_at,
  u.made_posts AS posts, u.made_likes AS likes, u.made_remixes AS remixes,
  ${follows ? "(SELECT COUNT(*) FROM follows f WHERE f.followee_id = u.id)" : 0} AS followers,
  ${follows ? "(SELECT COUNT(*) FROM follows f WHERE f.follower_id = u.id)" : 0} AS following
  FROM ${from}`;

const shape = (r: Row): Maker => ({ ...r, socials: parseSocials(r.socials), skills: splitList(r.skills), hire_open: !!r.hire_open, hire_types: splitList(r.hire_types) });

export async function getMaker(handle: string) {
  if (!/^[a-z0-9_-]{2,24}$/i.test(handle)) return null;
  const r = await first<Row>(`${await select()} WHERE u.handle = ? AND u.suspended_at IS NULL`, handle.toLowerCase());
  return r ? shape(r) : null;
}

// The first condition is the one the index "users_makers" is made for, so it must stay written the same way.
const LISTED = "u.suspended_at IS NULL AND (u.made_posts > 0 OR u.hire_open = 1)";

export async function listMakers(o: { q?: string; skill?: string; type?: string; hireOnly?: boolean; limit?: number }) {
  const q = cleanWords(o.q), skill = cleanWords(o.skill), where = [LISTED], args: unknown[] = [];
  if (tooShort(q)) return [];
  const found = q || skill || o.type ? await findWords("maker", q, { skills: skill, types: o.type }) : "many";
  if (found === "none") return [];
  if (found !== "many") args.push(found.match);
  if (o.hireOnly) where.push("u.hire_open = 1");
  if (skill) where.push("(',' || LOWER(u.skills) || ',') LIKE ?"), args.push(`%,${skill.toLowerCase()},%`);
  if (o.type) where.push("(',' || u.hire_types || ',') LIKE ?"), args.push(`%,${o.type},%`);
  if (q) {
    const like = `%${q}%`;
    where.push("(u.name LIKE ? OR u.handle LIKE ? OR u.headline LIKE ? OR u.skills LIKE ? OR u.location LIKE ?)");
    args.push(like, like, like, like, like);
  }
  const from = found === "many" ? "users u" : "(SELECT rowid AS r FROM maker_words WHERE maker_words MATCH ?) m CROSS JOIN users u ON u.rowid = m.r";
  const rows = await all<Row>(`${await select(from, false)} WHERE ${where.join(" AND ")} ORDER BY u.hire_open DESC, u.made_likes DESC, u.made_posts DESC LIMIT ?`, ...args, Math.min(o.limit ?? 48, 96));
  return rows.map(shape);
}

type Cover = { owner_id: string; id: string; images: string; w: number; h: number; round: number; title: string };

export async function makerCovers(ids: string[]): Promise<Record<string, Cover[]>> {
  if (!ids.length) return {};
  const rows = await all<Cover>(
    `SELECT p.owner_id, p.id, p.images, p.w, p.h, p.round, p.title FROM json_each(?) o CROSS JOIN posts p
     ON p.id IN (SELECT id FROM posts WHERE owner_id = o.value AND hidden = 0 ORDER BY likes DESC, created_at DESC LIMIT 3)
     CROSS JOIN posts x INDEXED BY posts_rank ON x.id = p.id ORDER BY o.key, x.likes DESC, x.created_at DESC`,
    JSON.stringify(ids),
  );
  const out: Record<string, Cover[]> = {};
  for (const r of rows) (out[r.owner_id] ??= []).push(r);
  return out;
}
