import { AdminKit } from "@/components/admin/kit";
import { AdminNav } from "@/components/admin/nav";
import { allows } from "@/lib/access";
import { adminPage, waiting } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { staff } = await adminPage("any");
  const w = allows(staff, "projects") ? await waiting() : null;
  return (
    <div className="wrap grid gap-6 pb-24 pt-8 lg:grid-cols-[190px_minmax(0,1fr)] lg:gap-12 lg:pt-12">
      <AdminNav owner={staff.owner} permissions={staff.permissions} todo={(w?.posts ?? 0) + (w?.reports ?? 0)} />
      <div className="min-w-0"><AdminKit>{children}</AdminKit></div>
    </div>
  );
}
