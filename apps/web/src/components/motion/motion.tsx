"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function RevealObserver() {
  const path = usePathname();
  useEffect(() => {
    const io = new IntersectionObserver(
      es => es.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not(.in)").forEach(el => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    const safety = setTimeout(() => document.querySelectorAll("[data-reveal]:not(.in)").forEach(el => el.getBoundingClientRect().top < innerHeight && el.classList.add("in")), 1500);
    return () => {
      io.disconnect();
      mo.disconnect();
      clearTimeout(safety);
    };
  }, [path]);
  return null;
}

// `now` is for a picture at the top of a page: it shows as soon as it is there, without waiting for this script.
export function FadeImg({ className = "", now = false, ...p }: React.ImgHTMLAttributes<HTMLImageElement> & { now?: boolean }) {
  const [ok, setOk] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (ref.current?.complete) setOk(true);
  }, []);
  if (now) return <img {...p} alt={p.alt ?? ""} className={className} fetchPriority="high" />;
  return <img ref={ref} {...p} loading="lazy" alt={p.alt ?? ""} className={`img-fade ${ok ? "ready" : ""} ${className}`} onLoad={() => setOk(true)} />;
}

export function Roll({ value }: { value: number }) {
  const prev = useRef(value);
  const dir = value >= prev.current ? "roll-up" : "roll-down";
  const changed = value !== prev.current;
  useEffect(() => {
    prev.current = value;
  }, [value]);
  return <span key={value} className={`tabular-nums ${changed ? dir : ""}`}>{value}</span>;
}
