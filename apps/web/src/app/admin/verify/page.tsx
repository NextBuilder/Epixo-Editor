import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { TwoFactorGate } from "@/components/admin/two-factor";
import { Shield } from "@/components/icons";
import { CHECKED_FOR, FRESH_FOR } from "@/lib/access";
import { twoFactorOf } from "@/lib/admin";
import { currentUser, now, staffOf } from "@/lib/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Confirm it is you", robots: { index: false, follow: false } };

export default async function Verify() {
  const user = await currentUser();
  if (!user || !(await staffOf(user))) notFound();
  if (now() - user.checked_at <= CHECKED_FOR) redirect("/admin");
  const on = !!(await twoFactorOf(user.id))?.confirmed_at;
  return (
    <div className="mx-auto max-w-[440px] px-5 pb-24 pt-14 text-center sm:pt-20">
      <span className="scale-in mx-auto grid size-16 place-items-center rounded-[20px] bg-signal text-white shadow-[0_14px_34px_-12px_rgb(0_113_227/0.55)]"><Shield size={32} weight="fill" /></span>
      <h1 className="t-title mt-6">{on ? "Confirm it is you" : "Protect the dashboard"}</h1>
      <TwoFactorGate on={on} recent={now() - user.signed_in_at <= FRESH_FOR} />
    </div>
  );
}
