// The totals of a day, and views that still have to be added to projects, each in one row of the database. Adding to a row
// writes one row however many names it holds.
export const VIEWS = "views";

export const addTotals = (e: CloudflareEnv, day: string, n: Map<string, number>) =>
  e.DB.prepare(`INSERT INTO totals (day, n) VALUES (?1, ?2) ON CONFLICT(day) DO UPDATE SET n =
    (SELECT json_group_object(name, n) FROM (SELECT key AS name, SUM(value) AS n FROM (SELECT key, value FROM json_each(totals.n) UNION ALL SELECT key, value FROM json_each(excluded.n)) GROUP BY key))`)
    .bind(day, JSON.stringify(Object.fromEntries(n)));

// Every hour, before the ranking, which looks at views.
export async function addViews(e: CloudflareEnv) {
  await e.DB.batch([
    e.DB.prepare(`UPDATE posts SET views = views + v.value FROM (SELECT key, value FROM json_each((SELECT n FROM totals WHERE day = '${VIEWS}'))) v WHERE posts.id = v.key`),
    e.DB.prepare(`DELETE FROM totals WHERE day = '${VIEWS}'`),
  ]);
}
