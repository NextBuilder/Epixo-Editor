import { AnnouncementManager, type Notice } from "@/components/admin/announcements";
import { adminPage } from "@/lib/admin";
import { all, now } from "@/lib/server";

export default async function Announcements() {
  await adminPage("announcements");
  const rows = await all<Notice>("SELECT id, body, link, link_label, live, ends_at, created_at, (ends_at IS NOT NULL AND ends_at <= ?) AS ended FROM announcements ORDER BY created_at DESC LIMIT 50", now());
  return <AnnouncementManager list={rows} />;
}
