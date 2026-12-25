"use client";

import { useState } from "react";

const date = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });

// Thirty days as thin columns in one colour. Point at a day, or step through with the arrow keys, to read it.
export function Bars({ title, days, unit, peak }: { title: string; days: { day: string; n: number }[]; unit: [one: string, many: string]; peak?: boolean }) {
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(1, ...days.map(d => d.n)), most = Math.max(...days.map(d => d.n)), total = peak ? most : days.reduce((s, d) => s + d.n, 0), shown = at === null ? null : days[at];
  const say = (n: number) => `${n.toLocaleString("en")} ${n === 1 ? unit[0] : unit[1]}`;
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientX - r.left) / r.width) * days.length))));
  };
  return (
    <figure className="card p-5">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-medium">{title}</span>
        <span className="text-[13px] text-mist">{shown ? date(shown.day) : peak ? "Busiest of the last 30 days" : "Last 30 days"}</span>
      </figcaption>
      <p className="mt-0.5 text-[24px] font-semibold tracking-tight" aria-live="off">{say(shown ? shown.n : total)}</p>
      <div
        className="mt-4 flex h-24 cursor-default touch-pan-y items-end gap-[2px] rounded-md shadow-[inset_0_-1px_0_var(--color-line)]" tabIndex={0} role="img" aria-label={`${title}, last 30 days: ${peak ? "" : `${say(total)}. `}Most in one day: ${most}.`}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setAt(a => Math.max(0, Math.min(days.length - 1, (a ?? days.length) + (e.key === "ArrowLeft" ? -1 : a === null ? -1 : 1)))); } }}
      >
        {days.map((d, i) => <span key={d.day} style={{ height: d.n ? `max(4px, ${(d.n / max) * 100}%)` : "2px", "--i": i } as React.CSSProperties} className={`bar-in min-w-0 flex-1 rounded-t-[4px] transition-colors ${d.n ? (at === null || at === i ? "bg-signal" : "bg-signal/35") : at === i ? "bg-graphite" : "bg-line-strong"}`} />)}
      </div>
      <div className="mt-2 flex justify-between text-[12px] text-mist" aria-hidden><span>{date(days[0].day)}</span><span>Today</span></div>
      <table className="sr-only"><caption>{title}</caption><tbody>{days.map(d => <tr key={d.day}><th scope="row">{date(d.day)}</th><td>{d.n}</td></tr>)}</tbody></table>
    </figure>
  );
}
