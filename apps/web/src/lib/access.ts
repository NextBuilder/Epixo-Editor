// Who may do what. Plain rules without a database, so tests can cover every case.
export const isProduction = (e: CloudflareEnv) => e.SITE_URL.startsWith("https://");

// The one owner, named by GitHub account number in the deployed settings. A handle could be claimed by someone else and a
// database row could be changed; this can only change by publishing the site again.
export const isOwnerId = (e: CloudflareEnv, githubId: string | null | undefined) => !!githubId && /^\d+$/.test(e.OWNER_GITHUB_ID ?? "") && githubId === e.OWNER_GITHUB_ID;

// Accounts belong to the owner and the admins alone until sign-in is "open". The owner's choice in the dashboard comes before
// SIGN_IN. Local copies with the test sign-in are always open.
export const signInOpen = (e: CloudflareEnv, choice?: string) => (choice || e.SIGN_IN) === "open" || (e.DEV_LOGIN === "1" && !isProduction(e));
export const maySignIn = (e: CloudflareEnv, githubId: string | null | undefined, o: { choice?: string; admin?: boolean } = {}) => signInOpen(e, o.choice) || isOwnerId(e, githubId) || !!o.admin;

// What the owner can hand to an admin. Everything else in the dashboard is the owner's alone: admins, settings, security,
// the audit log, backups and deleting accounts.
export const PERMISSIONS = [
  ["monitor", "See activity", "Visitors, sign-ups and how the site is used"],
  ["projects", "Manage projects", "Approve, edit, feature, hide and remove published projects and comments"],
  ["people", "Manage people", "Edit profiles, set AI credits and suspend accounts"],
  ["badges", "Manage badges", "Create badges, and verify or badge makers"],
  ["announcements", "Post announcements", "Show a message at the top of the site"],
] as const;
export type Permission = (typeof PERMISSIONS)[number][0];
export type Need = Permission | "owner";
export const ROLE_PRESETS: [string, Permission[]][] = [["Moderator", ["projects"]], ["Community manager", ["monitor", "projects", "badges", "announcements"]], ["Support", ["people"]]];

export const readPermissions = (list: string | null | undefined) => PERMISSIONS.map(p => p[0]).filter(p => (list ?? "").split(",").includes(p));

export type Staff = { owner: boolean; permissions: Permission[] };
export const allows = (s: Staff | null, need: Need) => !!s && (s.owner || (need !== "owner" && s.permissions.includes(need)));
// Admins cannot touch the owner, each other or themselves. Only the owner can manage admins, and nobody can manage the owner.
export const mayManage = (s: Staff | null, target: { owner: boolean; admin: boolean }) => !!s && !target.owner && (s.owner || !target.admin);

// A dashboard session lasts half a day after a two-factor code. Changes that matter most need a code from the last few minutes.
export const CHECKED_FOR = 12 * 3600, FRESH_FOR = 10 * 60;
