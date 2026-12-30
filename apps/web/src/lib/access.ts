// Who may do what. Plain rules without a database, so tests can cover every case.
export const isProduction = (e: CloudflareEnv) => e.SITE_URL.startsWith("https://");

const isNumber = (id: string | null | undefined): id is string => /^\d+$/.test(id ?? "");

// The one owner, named by GitHub account number in the deployed settings. A handle could be claimed by someone else and a
// database row could be changed; this can only change by publishing the site again.
export const isOwnerId = (e: CloudflareEnv, githubId: string | null | undefined) => isNumber(githubId) && githubId === e.OWNER_GITHUB_ID;
// The Google account the owner may use as well, named the same way.
export const isOwnerGoogle = (e: CloudflareEnv, googleId: string | null | undefined) => isNumber(googleId) && googleId === e.OWNER_GOOGLE_ID;

// Accounts belong to the owner alone until sign-in is "open". The owner's choice in the dashboard comes before SIGN_IN.
// Local copies with the test sign-in are always open.
export const signInOpen = (e: CloudflareEnv, choice?: string) => (choice || e.SIGN_IN) === "open" || (e.DEV_LOGIN === "1" && !isProduction(e));
export const maySignIn = (e: CloudflareEnv, githubId: string | null | undefined, choice?: string) => signInOpen(e, choice) || isOwnerId(e, githubId);

export const PROVIDERS = ["github", "google", "apple"] as const;
export type Provider = (typeof PROVIDERS)[number];

// Every way to sign in whose keys are set.
export function configured(e: CloudflareEnv): Provider[] {
  const ready: Record<Provider, boolean> = {
    github: !!(e.GITHUB_CLIENT_ID && e.GITHUB_CLIENT_SECRET),
    google: !!(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET),
    apple: !!(e.APPLE_CLIENT_ID && e.APPLE_TEAM_ID && e.APPLE_KEY_ID && e.APPLE_PRIVATE_KEY),
  };
  return PROVIDERS.filter(p => ready[p]);
}
// The ones on the sign-in page. While accounts are the owner's alone, only those that can prove it is the owner.
export const offered = (e: CloudflareEnv, choice?: string) => configured(e).filter(p => p === "github" || signInOpen(e, choice) || (p === "google" && isNumber(e.OWNER_GOOGLE_ID)));

// Whether someone who has just proved who they are with a provider gets in. `account` is the GitHub number of the Epixo
// account their identity is linked to, or null when there is none yet. The owner's account opens only for an identity named
// in the deployed settings, so linking another one in the database gives nothing.
export function admit(e: CloudflareEnv, provider: Provider, id: string, account: { github_id: string | null } | null, choice?: string): "owner" | "member" | "closed" | "link-first" | "refused" {
  const proven = provider === "github" ? isOwnerId(e, id) : provider === "google" && isOwnerGoogle(e, id);
  if (account ? isOwnerId(e, account.github_id) : provider === "github" && proven) return proven ? "owner" : "refused";
  if (proven) return "link-first";
  return signInOpen(e, choice) ? "member" : "closed";
}

// A dashboard session lasts half a day after a two-factor code. Changes that matter most need a code from the last few minutes.
export const CHECKED_FOR = 12 * 3600, FRESH_FOR = 10 * 60;

// What someone has to do before their ways to sign in can change, or null when nothing is left. A browser left signed in
// somewhere must not be able to add a stranger's account.
export function beforeLinking(e: CloudflareEnv, u: { github_id: string | null; owner: boolean; signed_in_at: number; checked_at: number }, now: number): "sign-in" | "two-factor" | null {
  const own = isOwnerId(e, u.github_id);
  if (now - u.signed_in_at > FRESH_FOR || (own && !u.owner)) return "sign-in";
  return own && now - u.checked_at > FRESH_FOR ? "two-factor" : null;
}
// The owner has no Apple number in the deployed settings, so Apple cannot open that account.
export const linkable = (e: CloudflareEnv, githubId: string | null) => configured(e).filter(p => p !== "apple" || !isOwnerId(e, githubId));
