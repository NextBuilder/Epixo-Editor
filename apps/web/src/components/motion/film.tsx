"use client";

import { useEffect, useRef, useState } from "react";
import { FadeImg, reduced } from "./motion";

const FILMS = "/designs/motion/", LENGTH = 2500;

// Pictures in /designs/motion have a short film beside them that starts and ends as the same picture. It plays once when
// the picture comes into view, and again when someone points at it.
export function FilmImg({ src, alt, i = 0 }: { src: string; alt?: string; i?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [film, setFilm] = useState("");

  useEffect(() => {
    const el = box.current;
    if (!el || !src.startsWith(FILMS)) return;
    if (reduced() || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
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
    io.observe(el);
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
      <FadeImg src={src} alt={alt} className="block size-full object-cover" loading="lazy" />
      {film && <img src={film} alt="" className="absolute inset-0 block size-full object-cover" />}
    </div>
  );
}
