import { SiteSettings } from "@/components/admin/settings";
import { signInOpen } from "@/lib/access";
import { adminPage } from "@/lib/admin";
import { env, settings } from "@/lib/server";

export default async function AdminSettings() {
  await adminPage("owner");
  const e = await env(), s = await settings(true);
  const soon = [!e.GOOGLE_CLIENT_ID && "Google", !e.APPLE_PRIVATE_KEY && "Apple"].filter(Boolean).join(" and ");
  return <SiteSettings s={s} open={signInOpen({ ...e, DEV_LOGIN: undefined }, s.sign_in)} soon={soon} />;
}
