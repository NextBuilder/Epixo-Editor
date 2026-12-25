import { AdminManager, type AdminRow } from "@/components/admin/admins";
import { readPermissions } from "@/lib/access";
import { adminPage } from "@/lib/admin";
import { all } from "@/lib/server";

export default async function Admins() {
  const { user } = await adminPage("owner");
  const rows = await all<Omit<AdminRow, "permissions"> & { permissions: string }>(
    "SELECT u.id, u.handle, u.name, u.avatar, a.title, a.permissions, (SELECT confirmed_at IS NOT NULL FROM two_factor t WHERE t.user_id = u.id) AS protected, (SELECT MAX(at) FROM audit x WHERE x.actor_id = u.id) AS acted_at FROM admins a JOIN users u ON u.id = a.user_id ORDER BY a.created_at",
  );
  return <AdminManager owner={{ handle: user.handle, name: user.name, avatar: user.avatar }} admins={rows.filter(r => r.id !== user.id).map(r => ({ ...r, permissions: readPermissions(r.permissions) }))} />;
}
