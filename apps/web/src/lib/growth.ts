// How full the database is. The plan sets what it may hold, and a full database refuses every save.
export function databaseUse(bytes: number, plan: string | undefined) {
  const most = (Number(plan) || 500) * 1e6, part = Math.floor((bytes / most) * 100);
  const name = (n: number) => (n >= 1e9 ? `${+(n / 1e9).toFixed(1)} GB` : `${n < 1e7 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)} MB`);
  return { part, text: `${name(bytes)} of ${name(most)}`, warn: part >= 80 ? "The database is over 80% full. Make room or move to a larger plan now, or saving will stop." : part >= 50 ? "The database is over half full. Plan to move old versions and projects to R2 storage." : null };
}

// A copy outside Cloudflare is the only one left if that account is ever lost.
export const REMIND_DAYS = 30;
export const copyIsOld = (downloaded: number | null, backups: number, now: number) => backups > 0 && now - (downloaded ?? 0) > REMIND_DAYS * 86400;
