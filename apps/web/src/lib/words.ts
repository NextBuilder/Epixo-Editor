import { all, first } from "./server";

// Finds projects and makers by parts of words, through the lists the database keeps in migrations/0015_fast_lists.sql.

// Above this many matches a page is found sooner by going down the sorted list, where every few rows is a match.
const MANY = 500;
export const SHORTEST = 2;

export const cleanWords = (q: string | undefined) => (q ?? "").replace(/[%_\p{Cc}]/gu, "").trim();
export const tooShort = (q: string) => !!q && [...q].length < SHORTEST;

const quote = (s: string) => `"${s.replaceAll('"', '""')}"`;

// What to ask the word list for, or "many", or "none". `whole` holds tags or skills that must match from comma to comma.
// The caller still compares the text itself, so an answer here only has to miss nothing.
export async function findWords(list: "post" | "maker", q: string, whole: Record<string, string | undefined> = {}): Promise<{ match: string } | "many" | "none"> {
  const parts = Object.entries(whole).filter(([, v]) => v).map(([column, v]) => `${column} : ${quote(`,${v},`)}`);
  if (q) {
    if ([...q].length > SHORTEST) parts.push(quote(q));
    else {
      // The list holds groups of three letters, so two letters mean every group that starts with them.
      const low = q.toLowerCase(), groups = await all<{ term: string }>(`SELECT term FROM ${list}_terms WHERE term >= ?1 AND term < ?2`, low, `${low}\u{10ffff}`);
      if (!groups.length) return "none";
      parts.push(`(${groups.map(g => quote(g.term)).join(" OR ")})`);
    }
  }
  const match = parts.join(" AND ");
  const n = (await first<{ n: number }>(`SELECT COUNT(*) AS n FROM (SELECT 1 FROM ${list}_words WHERE ${list}_words MATCH ? LIMIT ${MANY + 1})`, match))?.n ?? 0;
  return n > MANY ? "many" : n ? { match } : "none";
}
