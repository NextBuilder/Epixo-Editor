"use client";

import { useEffect, useState } from "react";
import { X } from "@/components/icons";
import type { Me } from "./use-me";

const KEY = "epixo.notice";

// One line above the header. Closing it hides that message for good in this browser.
export function Announcement({ notice }: { notice: Me["notice"] }) {
  const [closed, setClosed] = useState(true);
  useEffect(() => { try { setClosed(!notice || localStorage.getItem(KEY) === notice.id); } catch { setClosed(false); } }, [notice]);
  if (!notice || closed) return null;
  const away = notice.link.startsWith("https:");
  return (
    <div className="notice-in bg-ink text-paper" role="status">
      <div className="wrap flex min-h-11 items-center gap-4 py-2 text-[14px]">
        <p className="min-w-0 flex-1 text-balance sm:text-center">
          {notice.body}
          {notice.link && <a href={notice.link} {...(away ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="ml-2 whitespace-nowrap font-semibold underline underline-offset-3">{notice.link_label || "Learn more"}</a>}
        </p>
        <button className="grid size-8 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100" aria-label="Close message" onClick={() => { try { localStorage.setItem(KEY, notice.id); } catch {} setClosed(true); }}><X size={15} /></button>
      </div>
    </div>
  );
}
