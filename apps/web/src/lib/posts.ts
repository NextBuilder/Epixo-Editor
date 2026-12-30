import type { Badge } from "@/components/tick";
import { all, badgeSql, first } from "./server";
import { cleanWords, findWords, tooShort } from "./words";

export type PostRow = {
  id: string;
  project_id: string | null;
  title: string;
  description: string;
  tags: string;
  board_id: string | null;
  board_label: string | null;
  brand: string | null;
  w: number;
  h: number;
  round: number;
  images: string;
  likes: number;
  remixes: number;
  views: number;
  comments: number;
  hidden: number;
  featured_at: number | null;
  suspended_at: number | null;
  created_at: number;
  owner_id: string;
  handle: string;
  name: string;
  avatar: string | null;
  badge: Badge;
  hire_open?: number;
  headline?: string;
  hot?: number;
  score?: number;
};
export type FullPost = PostRow & { remix_of: string | null; updated_at: number };

// A project's design is large and stands in the middle of its row, so reading anything behind it means reading past the whole
// design. Lists read those columns from the index posts_rank instead, as x. Lists therefore show only what is in one of the two.
const EARLY = "p.id, p.project_id, p.title, p.description, p.tags, p.board_id, p.board_label, p.brand, p.w, p.h, p.round, p.images, p.owner_id, u.suspended_at, u.handle, u.name, u.avatar, u.hire_open, u.headline";
const LATE = ["likes", "remixes", "views", "comments", "hidden", "featured_at", "created_at"], BESIDE = "CROSS JOIN posts x INDEXED BY posts_rank ON x.id = p.id";
const late = (from: string) => LATE.map(c => `${from}.${c}`).join(", ");
// What posts.score is, for x.
const SCORE = "(x.likes * 3 + x.remixes * 5)";

export type Sort = "trending" | "new" | "top";

// How each list is sorted, down to the project itself, so the next part of a list starts exactly after the last one shown.
const ORDER: Record<Sort, string[]> = { trending: ["hot", "id"], top: ["score", "created_at", "id"], new: ["created_at", "id"] };

// Where a list went on: the place of its last project.
export const placeOf = (p: PostRow, sort: Sort) => ORDER[sort].map(k => p[k as "hot"]).join("~");
function readPlace(after: string | undefined, sort: Sort): (string | number)[] | null {
  const parts = after?.split("~"), id = parts?.pop();
  if (!parts || !id || !/^[\w-]{1,40}$/.test(id) || parts.length !== ORDER[sort].length - 1) return null;
  const numbers = parts.map(Number);
  return numbers.every(Number.isFinite) ? [...numbers, id] : null;
}

type Wanted = { q?: string; brand?: string; board?: string; tag?: string; owner?: string; following?: string; saved?: string; sort?: Sort; limit?: number; after?: string; includeHidden?: boolean };

// These report a database fault instead of hiding it: an empty list must mean that there is nothing.
// CROSS JOIN keeps the order written here: first the shortest way to the right projects, then the projects themselves.
export async function listPosts(o: Wanted) {
  const q = cleanWords(o.q), sort = o.sort ?? "trending", where: string[] = [], args: unknown[] = [];
  if (tooShort(q)) return [];
  const found = q || o.tag ? await findWords("post", q, { tags: o.tag }) : "many";
  if (found === "none") return [];
  const keys = ORDER[sort], place = readPlace(o.after, sort), most = Math.min(o.limit ?? 24, 120);
  let from = "posts p";
  if (found !== "many") from = "(SELECT rowid AS r FROM post_words WHERE post_words MATCH ?) m CROSS JOIN posts p ON p.rowid = m.r", args.push(found.match);
  else if (o.following && sort === "new" && !o.brand && !o.tag && !q) {
    // The newest few of each person are enough: nothing older of theirs can be in this part of the list.
    from = `(SELECT followee_id AS who FROM follows WHERE follower_id = ?) f CROSS JOIN posts p ON p.id IN (SELECT id FROM posts WHERE owner_id = f.who AND +hidden = 0 ${place ? "AND (created_at, id) < (?, ?)" : ""} ORDER BY created_at DESC, id DESC LIMIT ?)`;
    args.push(o.following, ...(place ?? []), most);
  } else if (o.following) from = "(SELECT followee_id AS who FROM follows WHERE follower_id = ?) f CROSS JOIN posts p ON p.owner_id = f.who", args.push(o.following);
  else if (o.saved) from = "(SELECT post_id FROM saves WHERE user_id = ?) s CROSS JOIN posts p ON p.id = s.post_id", args.push(o.saved);
  // The plus sign keeps the database from going through every shown project when the shorter way is already written above.
  const walk = from === "posts p", key = (k: string) => (walk ? `p.${k}` : k === "score" ? SCORE : `x.${k}`);
  if (!o.includeHidden) where.push(`${walk ? "p" : "+x"}.hidden = 0 AND u.suspended_at IS NULL`);
  if (o.owner) where.push("p.owner_id = ?"), args.push(o.owner);
  if (o.following && found !== "many") where.push("p.owner_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)"), args.push(o.following);
  if (o.brand) where.push("p.brand = ?"), args.push(o.brand);
  if (o.board) where.push("p.board_id = ?"), args.push(o.board);
  if (o.tag) where.push("(',' || p.tags || ',') LIKE ?"), args.push(`%,${o.tag},%`);
  if (q) {
    const like = `%${q}%`;
    where.push("(p.title LIKE ? OR p.description LIKE ? OR p.tags LIKE ? OR p.board_label LIKE ? OR u.handle LIKE ?)");
    args.push(like, like, like, like, like);
  }
  if (place) where.push(`(${keys.map(key).join(", ")}) < (${keys.map(() => "?").join(", ")})`), args.push(...place);
  args.push(most);
  return all<PostRow>(
    `SELECT ${EARLY}, ${late("x")}, x.hot, ${SCORE} AS score, ${await badgeSql()}
     FROM (SELECT p.rowid AS r FROM ${from} ${walk ? "" : BESIDE} CROSS JOIN users u ON u.id = p.owner_id ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${keys.map(k => `${key(k)} DESC`).join(", ")} LIMIT ?) k
     CROSS JOIN posts p ON p.rowid = k.r ${BESIDE} CROSS JOIN users u ON u.id = p.owner_id ORDER BY ${keys.map(k => (k === "score" ? SCORE : `x.${k}`) + " DESC").join(", ")}`,
    ...args,
  );
}

export async function getPost(id: string) {
  return first<FullPost>(`SELECT ${EARLY}, ${late("p")}, p.remix_of, p.updated_at, ${await badgeSql()} FROM posts p JOIN users u ON u.id = p.owner_id WHERE p.id = ?`, id);
}

export const postBrands = () => all<{ brand: string }>("SELECT brand FROM brand_counts WHERE n > 0 ORDER BY n DESC, brand");
