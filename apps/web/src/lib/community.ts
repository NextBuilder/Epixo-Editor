import { listPosts, placeOf, type Sort } from "./posts";
import { cleanWords } from "./words";

export const VIEWS = ["trending", "new", "top", "following"] as const;
export type View = (typeof VIEWS)[number];
export type Filters = Partial<Record<"q" | "brand" | "sort" | "tag" | "after", string | string[]>>;
export const PER = 24;

// What the address asks for, for the Community page and for "Show more".
export function readFilters(asked: Filters) {
  // An address can name the same thing twice. The first one counts.
  const f = Object.fromEntries(Object.entries(asked).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as Partial<Record<keyof Filters, string>>;
  const view: View = VIEWS.find(v => v === f.sort) ?? "trending";
  return {
    view, q: cleanWords(f.q?.slice(0, 80)), brand: f.brand?.slice(0, 40) || undefined,
    tag: f.tag?.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20) || undefined, after: f.after?.slice(0, 80) || undefined,
  };
}

// One part of the list, and where the next one starts.
export async function communityPart(f: ReturnType<typeof readFilters>, me: string | undefined, per = PER) {
  const sort: Sort = f.view === "following" ? "new" : f.view;
  if (f.view === "following" && !me) return { posts: [], next: null };
  const list = await listPosts({ q: f.q, brand: f.brand, tag: f.tag, after: f.after, sort, following: f.view === "following" ? me : undefined, limit: per + 1 }), posts = list.slice(0, per);
  return { posts, next: list.length > per ? placeOf(posts.at(-1)!, sort) : null };
}
