import { BadgeManager } from "@/components/admin/badges";
import { adminPage } from "@/lib/admin";
import type { BadgeLook } from "@/lib/badges";
import { all } from "@/lib/server";

export default async function Badges() {
  await adminPage("badges");
  return <BadgeManager badges={await all<BadgeLook & { people: number }>("SELECT b.id, b.name, b.icon, b.color, b.note, (SELECT COUNT(*) FROM user_badges x WHERE x.badge_id = b.id) AS people FROM badges b ORDER BY b.name")} />;
}
