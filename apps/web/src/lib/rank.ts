// A project's place in "Trending": featured ones first, newest first, then the liked, remixed, discussed and viewed ones, less
// every hour. Any rank is far below a date, so featured ones always come first.
const AGE = "((unixepoch() - created_at) / 3600.0 + 2)";
export const RANK = `CASE WHEN featured_at IS NOT NULL THEN featured_at ELSE (likes * 3 + remixes * 5 + comments * 2 + views * 0.05 + 1) / (${AGE} * ${AGE}) END`;

const AT_ONCE = 5000;

// Every hour. A rank is only written again once it is over 10% off, because each one written counts as several rows of the
// hundred thousand a day that are free. A new project is then right every hour, and one that is a month old every few days.
export async function rankPosts(e: CloudflareEnv) {
  for (let from = ""; ; ) {
    const end = await e.DB.prepare(`SELECT id FROM posts WHERE id > ? ORDER BY id LIMIT 1 OFFSET ${AT_ONCE - 1}`).bind(from).first<{ id: string }>();
    await e.DB.prepare(`UPDATE posts SET hot = ${RANK} WHERE id IN (SELECT id FROM (SELECT id, hot, ${RANK} AS rank FROM posts INDEXED BY posts_rank WHERE id > ?1 AND (?2 IS NULL OR id <= ?2))
      WHERE ABS(rank - hot) > hot * 0.1)`).bind(from, end?.id ?? null).run();
    if (!end) return;
    from = end.id;
  }
}
