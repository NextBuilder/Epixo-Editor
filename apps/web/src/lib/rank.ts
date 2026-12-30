// A project's place in "Trending": featured ones first, newest first, then the liked, remixed, discussed and viewed ones, less
// every hour. Any rank is far below a date, so featured ones always come first.
const AGE = "((unixepoch() - created_at) / 3600.0 + 2)";
export const RANK = `CASE WHEN featured_at IS NOT NULL THEN featured_at ELSE (likes * 3 + remixes * 5 + comments * 2 + views * 0.05 + 1) / (${AGE} * ${AGE}) END`;

const AT_ONCE = 5000, EXACT = 500;

// Every hour. The first few hundred places are always exact. Further down a rank is only written again once it is over 5% off,
// because writing costs far more than reading.
export async function rankPosts(e: CloudflareEnv) {
  const low = await e.DB.prepare(`SELECT hot FROM posts WHERE hidden = 0 ORDER BY hot DESC LIMIT 1 OFFSET ${EXACT}`).first<{ hot: number }>();
  for (let from = ""; ; ) {
    const end = await e.DB.prepare(`SELECT id FROM posts WHERE id > ? ORDER BY id LIMIT 1 OFFSET ${AT_ONCE - 1}`).bind(from).first<{ id: string }>();
    await e.DB.prepare(`UPDATE posts SET hot = ${RANK} WHERE id IN (SELECT id FROM (SELECT id, hot, ${RANK} AS rank FROM posts INDEXED BY posts_rank WHERE id > ?1 AND (?2 IS NULL OR id <= ?2))
      WHERE ABS(rank - hot) > hot * 0.05 OR (hot >= ?3 AND rank != hot))`).bind(from, end?.id ?? null, low?.hot ?? 0).run();
    if (!end) return;
    from = end.id;
  }
}
