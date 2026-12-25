"use client";

import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { X } from "@/components/icons";

// A small window over the page. Escape and a press outside close it, and Tab stays inside.
export function Sheet({ title, onClose, onSubmit, children }: { title: string; onClose: () => void; onSubmit?: () => void; children: ReactNode }) {
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const was = document.activeElement as HTMLElement | null;
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const all = [...box.current!.querySelectorAll<HTMLElement>("button:not(:disabled), input")], first = all[0], last = all[all.length - 1];
      if (e.shiftKey ? document.activeElement === first : document.activeElement === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    };
    addEventListener("keydown", keys);
    if (!box.current!.contains(document.activeElement)) box.current!.querySelector<HTMLElement>("button")?.focus();
    return () => { removeEventListener("keydown", keys); was?.focus(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="scrim-in fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={e => e.target === e.currentTarget && onClose()} role="dialog" aria-modal aria-labelledby="sheet-title">
      <form ref={box} className="sheet-in w-full max-w-[440px] rounded-t-[28px] bg-raised p-6 pb-8 shadow-[var(--shadow-float)] sm:rounded-[28px] sm:p-7" onSubmit={(e: FormEvent) => { e.preventDefault(); onSubmit?.(); }}>
        <div className="flex items-start justify-between gap-4">
          <h2 id="sheet-title" className="t-name min-w-0 truncate">{title}</h2>
          <button type="button" className="btn-icon -mr-2 -mt-1 grid shrink-0 place-items-center" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </form>
    </div>
  );
}
