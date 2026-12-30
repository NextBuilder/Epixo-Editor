const name = (n: number) => (n >= 1e9 ? `${+(n / 1e9).toFixed(1)} GB` : `${n < 1e7 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)} MB`);

// Pictures, backups and earlier versions. R2 holds 10 GB for free and then costs money; KV holds 1 GB for free and then stops.
export function filesUse(bytes: number, r2: boolean) {
  const most = r2 ? 10e9 : 1e9, part = Math.floor((bytes / most) * 100), full = part >= 80 ? "over 80% full" : "over half full";
  return { part, text: `${name(bytes)} of ${name(most)}`, warn: part < 50 ? null : `File storage is ${full}. ${r2 ? "Above 10 GB, Cloudflare charges for it" : "Switch on R2 storage, or backups and pictures will stop"}.` };
}

// How full the database is. The plan sets what it may hold, and a full database refuses every save.
export function databaseUse(bytes: number, plan: string | undefined) {
  const most = (Number(plan) || 500) * 1e6, part = Math.floor((bytes / most) * 100);
  return { part, text: `${name(bytes)} of ${name(most)}`, warn: part >= 80 ? "The database is over 80% full. Make room or move to a larger plan now, or saving will stop." : part >= 50 ? "The database is over half full. Plan to move projects nobody has opened for a while to R2 storage, or a larger plan." : null };
}

// A copy outside Cloudflare is the only one left if that account is ever lost.
export const REMIND_DAYS = 30;
export const copyIsOld = (downloaded: number | null, backups: number, now: number) => backups > 0 && now - (downloaded ?? 0) > REMIND_DAYS * 86400;
