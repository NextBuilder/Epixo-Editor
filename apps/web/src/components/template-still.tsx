"use client";

import { useEffect, useRef, useState } from "react";
import { Device } from "./device";
import { playStill, renderStill, templateProject, type LvBoard } from "@/lib/lvgl";

export function TemplateStill({ board, template, screen = 0, width = "100%", bare = false, max }: { board: LvBoard; template: string; screen?: number; width?: number | string; bare?: boolean; max?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = cv.current!;
    const card = el.closest("a, button") ?? el;
    let dead = false, over = false, project: unknown = null;
    setDone(false);
    const enter = (e: Event) => {
      if ((e as PointerEvent).pointerType !== "mouse") return;
      over = true;
      if (project) playStill(el, project, screen, () => over && !dead);
    };
    const leave = () => (over = false);
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    const io = new IntersectionObserver(
      async ([en]) => {
        if (!en.isIntersecting) return;
        io.disconnect();
        try {
          const p = await templateProject(template, board);
          if (dead) return;
          await renderStill(el, p, screen, max);
          if (dead) return;
          project = p;
          setDone(true);
        } catch {}
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => {
      dead = true;
      io.disconnect();
      card.removeEventListener("pointerenter", enter);
      card.removeEventListener("pointerleave", leave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.w, board.h, board.round, board.look, board.colours, template, screen, max]);

  const canvasEl = <canvas ref={cv} width={board.w} height={board.h} className={`block size-full ${Math.min(board.w, board.h) <= 80 ? "[image-rendering:pixelated]" : ""} transition-[opacity,transform] duration-700 ${done ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`} aria-label={`${template} template rendered by LVGL at ${board.w} by ${board.h}`} />;
  const canvas = (
    <>
      {!done && <span className="shimmer absolute inset-0" aria-hidden />}
      {canvasEl}
      {board.tint && <span className="pointer-events-none absolute inset-0 mix-blend-multiply" style={{ background: board.tint }} aria-hidden />}
    </>
  );
  if (bare) return canvas;
  return (
    <Device w={board.w} h={board.h} round={board.round} width={width}>
      {canvas}
    </Device>
  );
}
