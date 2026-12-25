"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Chart, Database, History, LayoutGrid, Medal, Megaphone, Shield, Sliders, Users, Key } from "@/components/icons";

const ITEMS = [
  ["/admin", "Overview", Chart, "monitor"],
  ["/admin/people", "People", Users, "people badges"],
  ["/admin/projects", "Projects", LayoutGrid, "projects"],
  ["/admin/badges", "Badges", Medal, "badges"],
  ["/admin/announcements", "Announcements", Megaphone, "announcements"],
  ["/admin/admins", "Admins", Key, "owner"],
  ["/admin/settings", "Settings", Sliders, "owner"],
  ["/admin/security", "Security", Shield, "any"],
  ["/admin/audit", "Audit log", History, "owner"],
  ["/admin/backups", "Backups", Database, "owner"],
] as const;

// Only what this person may open. The server checks again on every page and every change.
export function AdminNav({ owner, permissions, todo }: { owner: boolean; permissions: string[]; todo: number }) {
  const path = usePathname(), box = useRef<HTMLElement>(null);
  useEffect(() => { box.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [path]);
  const may = (need: string) => owner || need === "any" || need.split(" ").some(n => permissions.includes(n));
  return (
    <nav ref={box} aria-label="Admin" className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:sticky lg:top-[76px] lg:mx-0 lg:flex-col lg:self-start lg:overflow-visible lg:px-0">
      {ITEMS.filter(i => may(i[3])).map(([href, label, Icon]) => {
        const on = path === href;
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`flex h-10 shrink-0 items-center gap-3 rounded-xl px-3 text-[15px] transition-colors ${on ? "bg-fill-strong font-medium text-ink" : "text-graphite hover:bg-fill hover:text-ink"}`}>
            <Icon size={18} weight={on ? "fill" : "regular"} className={on ? "text-signal" : ""} />
            {label}
            {href === "/admin/projects" && todo > 0 && <span className="ml-auto rounded-full bg-signal px-1.5 text-[12px] font-semibold leading-5 text-white" aria-label={`${todo} waiting`}>{todo}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
