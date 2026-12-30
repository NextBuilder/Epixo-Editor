import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { SettingsForm } from "@/components/settings-form";
import { parseSocials, splitList } from "@/lib/profile";
import { isOwnerId, linkable } from "@/lib/access";
import { LABEL, NUMBER_COOKIE } from "@/lib/auth";
import { StorageUse } from "@/components/storage-use";
import { storageOf } from "@/lib/storage";
import { all, currentUser, env, first } from "@/lib/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default async function Settings({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const u = await currentUser();
  if (!u) redirect("/login?next=/settings");
  const posts = await all<{ id: string; title: string }>("SELECT id, title FROM posts WHERE owner_id = ? AND hidden = 0 ORDER BY created_at DESC LIMIT 100", u.id);
  const e = await env(), { link } = await searchParams, own = isOwnerId(e, u.github_id);
  const [has, storage] = await Promise.all([first<{ google: number; apple: number }>("SELECT google_id IS NOT NULL AS google, apple_id IS NOT NULL AS apple FROM users WHERE id = ?", u.id), storageOf(u.id)]);
  const linked = { github: !!u.github_id, google: !!has?.google, apple: !!has?.apple };
  const number = link === "number" && u.owner ? /^\d{5,30}$/.exec((await cookies()).get(NUMBER_COOKIE)?.value ?? "")?.[0] : undefined;
  return (
    <div className="wrap-narrow pt-12 sm:pt-16">
      <h1 className="t-title">Settings</h1>
      <SettingsForm
        posts={posts}
        storage={<StorageUse {...storage} />}
        signIn={{ methods: linkable(e, u.github_id).map(id => ({ id, label: LABEL[id], linked: linked[id], fixed: own && id === "github" })), result: link, number }}
        user={{
          name: u.name, handle: u.handle, bio: u.bio ?? "", avatar: u.avatar, headline: u.headline, location: u.location,
          socials: parseSocials(u.socials), skills: splitList(u.skills), hire_open: !!u.hire_open, hire_types: splitList(u.hire_types),
          hire_rate: u.hire_rate, hire_note: u.hire_note, pinned_post: u.pinned_post,
        }}
      />
    </div>
  );
}
