export const BACKUP_HOURS = 26;

type Ask = (sql: string, ...args: unknown[]) => Promise<{ migrated: number; backup: number | null } | null>;

// What is wrong with the site right now, for the log only. An empty list means all is well.
export async function faults(ask: Ask, newest: string, now: number, hasKey: boolean): Promise<string[]> {
  const out = hasKey ? [] : ["DATA_KEY is missing or shorter than 32 characters"];
  try {
    // The tables people's work lives in are named here, so losing one counts as a fault even when the rest answers.
    const r = await ask(
      `SELECT (SELECT COUNT(*) FROM d1_migrations WHERE name = ?) AS migrated, (SELECT MAX(at) FROM backups) AS backup,
       (SELECT 1 FROM users LIMIT 1), (SELECT 1 FROM projects LIMIT 1), (SELECT 1 FROM posts LIMIT 1)`,
      newest,
    );
    if (!r?.migrated) out.push(`${newest} is not applied`);
    if (now - (r?.backup ?? 0) > BACKUP_HOURS * 3600) out.push("no recent backup");
    return out;
  } catch (e) {
    return [...out, `the database did not answer: ${(e as Error).message}`];
  }
}
