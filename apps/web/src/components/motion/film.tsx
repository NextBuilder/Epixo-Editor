"use client";

import { useEffect, useRef, useState } from "react";
import { FadeImg, reduced } from "./motion";

const FILMS = "/designs/motion/", LENGTH = 2500;

// Pictures in /designs/motion have a short film beside them that starts and ends as the same picture. It plays once when
// the picture comes into view, and again when someone points at it. It is only fetched then, and never before the page is done.
export function FilmImg({ src, alt, i = 0, srcSet, sizes, now }: { src: string; alt?: string; i?: number; srcSet?: string; sizes?: string; now?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [film, setFilm] = useState("");

  useEffect(() => {
    const el = box.current;
    if (!el || !src.startsWith(FILMS)) return;
    const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (reduced() || net?.saveData || /2g/.test(net?.effectiveType ?? "")) return;
    let data: Promise<Blob | null> | undefined, playing = false, gone = false, wait: ReturnType<typeof setTimeout> | undefined, url = "";
    const stop = () => {
      playing = false;
      URL.revokeObjectURL(url);
      if (!gone) setFilm("");
    };
    const play = async () => {
      if (playing) return;
      playing = true;
      data ??= fetch(src.replace(/\.png$/, ".webp")).then(r => (r.ok ? r.blob() : null)).catch(() => null);
      const blob = await data;
      if (!blob || gone) return void (playing = false);
      // A new address every time, because a picture that has played does not start again.
      url = URL.createObjectURL(blob);
      setFilm(url);
      wait = setTimeout(stop, LENGTH);
    };
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      wait = setTimeout(play, 350 + i * 180);
    }, { threshold: 0.7 });
    const watch = () => { if (!gone) io.observe(el); };
    if (document.readyState === "complete") watch();
    else addEventListener("load", watch, { once: true });
    const host = el.closest("article") ?? el, point = (e: PointerEvent) => { if (e.pointerType === "mouse") play(); };
    host.addEventListener("pointerenter", point as EventListener);
    return () => {
      gone = true;
      io.disconnect();
      clearTimeout(wait);
      if (url) URL.revokeObjectURL(url);
      host.removeEventListener("pointerenter", point as EventListener);
    };
  }, [src, i]);

  return (
    <div ref={box} className="relative size-full">
      <FadeImg src={src} srcSet={srcSet} sizes={sizes} now={now} alt={alt} className="block size-full object-cover" />
      {film && <img src={film} alt="" className="absolute inset-0 block size-full object-cover" />}
    </div>
  );
}
