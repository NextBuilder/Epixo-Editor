"use client";

import { useEffect, useState } from "react";
import { X } from "@/components/icons";

const KEY = "epixo.notice";

type Notice = { id: string; body: string; link: string; link_label: string };

// One line above the header. Closing it hides that message for good in this browser. worker.ts writes it on the page itself.
export function Announcement() {
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => {
    try {
      const n = JSON.parse(document.documentElement.dataset.notice ?? "null") as Notice | null;
      let closed = null;
      try { closed = localStorage.getItem(KEY); } catch {}
      if (n && closed !== n.id) setNotice(n);
    } catch {}
  }, []);
  if (!notice) return null;
  const away = notice.link.startsWith("https:");
  return (
    <div className="notice-in bg-ink text-paper" role="status">
      <div className="wrap flex min-h-11 items-center gap-4 py-2 text-[14px]">
        <p className="min-w-0 flex-1 text-balance sm:text-center">
          {notice.body}
          {notice.link && <a href={notice.link} {...(away ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="ml-2 whitespace-nowrap font-semibold underline underline-offset-3">{notice.link_label || "Learn more"}</a>}
        </p>
        <button className="grid size-8 shrink-0 place-items-center rounded-full opacity-70 hover:opacity-100" aria-label="Close message" onClick={() => { try { localStorage.setItem(KEY, notice.id); } catch {} setNotice(null); }}><X size={15} /></button>
      </div>
    </div>
  );
}
