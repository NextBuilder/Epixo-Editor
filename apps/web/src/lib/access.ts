export const isProduction = (e: CloudflareEnv) => e.SITE_URL.startsWith("https://");
export const adminIds = (e: CloudflareEnv) => (e.ADMIN_GITHUB_IDS ?? "").split(",").map(s => s.trim()).filter(s => /^\d+$/.test(s));

// Accounts belong to the admins alone until SIGN_IN is "open". Local copies with the test sign-in are always open.
export const signInOpen = (e: CloudflareEnv) => e.SIGN_IN === "open" || (e.DEV_LOGIN === "1" && !isProduction(e));
export const maySignIn = (e: CloudflareEnv, githubId: string | null | undefined) => signInOpen(e) || (!!githubId && adminIds(e).includes(githubId));
