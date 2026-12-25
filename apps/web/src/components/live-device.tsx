"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { Device } from "./device";
import { calm, createEngine, lvgl, rise, templateProject, type LvBoard } from "@/lib/lvgl";

// The live screen is drawn a little larger than the display, so it stays sharp on a high-resolution monitor.
const GROW = 1.5;

// A template as a picture that becomes the real thing, running on LVGL, as soon as someone reaches for it.
export function LiveDevice({ board, template, picture, width }: { board: LvBoard; template: string; picture: string; width: number | string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = cv.current!, ctx = el.getContext("2d")!;
    let eng: any = null, raf = 0, dead = false, started = false, visible = true, last = 0, downAt = 0, up: any = 0, early: number[] | null = null;

    const frame = (t: number) => {
      const dt = last ? Math.min(100, t - last) : 16;
      last = t;
      if (visible && !document.hidden && eng.tick(dt)) eng.paint(ctx);
      raf = requestAnimationFrame(frame);
    };
    const press = ([x, y]: number[]) => {
      clearTimeout(up);
      downAt = performance.now();
      eng.pointer(x, y, true);
      eng.tick(1);
    };
    const release = ([x, y]: number[]) => {
      eng.pointer(x, y, true);
      up = setTimeout(() => eng.pointer(x, y, false), Math.max(0, 70 - (performance.now() - downAt)));
    };
    const start = async () => {
      if (started) return;
      started = true;
      try {
        const { E } = await lvgl();
        const p = E.enlarge(await templateProject(template, board), GROW), script = E.toScript(p), e = await createEngine(p.board.w, p.board.h);
        await e.ready(script);
        if (dead) return;
        eng = e;
        el.width = p.board.w;
        el.height = p.board.h;
        eng.exec(script);
        if (calm()) eng.renderTo(ctx, 300);
        else {
          eng.exec(E.riseScript(p.screens[0], 0));
          eng.renderTo(ctx, 1);
          rise(eng, p.screens[0], () => !dead);
        }
        setLive(true);
        raf = requestAnimationFrame(frame);
        // The first tap, made while the engine was still on its way.
        if (early) { press(early); release(early); }
      } catch {
        started = false;
      }
    };
    const xy = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * el.width, ((e.clientY - r.top) / r.height) * el.height];
    };
    const down = (e: PointerEvent) => {
      if (!eng) return;
      el.setPointerCapture(e.pointerId);
      press(xy(e));
    };
    const move = (e: PointerEvent) => {
      if (eng && el.hasPointerCapture(e.pointerId)) eng.pointer(...xy(e), true);
    };
    const lift = (e: PointerEvent) => {
      if (eng) return release(xy(e));
      early = xy(e);
      start();
    };
    const cancel = (e: PointerEvent) => eng && release(xy(e));
    // On a computer the screen comes alive by itself, once the page has finished loading.
    let idle: any = 0;
    const later = () => (idle = setTimeout(() => visible && start(), 1200));
    const slow = (navigator as any).connection?.saveData;
    if (matchMedia("(hover: hover) and (min-width: 768px)").matches && !calm() && !slow) document.readyState === "complete" ? later() : addEventListener("load", later, { once: true });
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
    io.observe(el);
    const on: [string, any][] = [["pointerenter", (e: PointerEvent) => e.pointerType === "mouse" && start()], ["pointerdown", down], ["pointermove", move], ["pointerup", lift], ["pointercancel", cancel]];
    on.forEach(([k, f]) => el.addEventListener(k, f));
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(up);
      clearTimeout(idle);
      removeEventListener("load", later);
      io.disconnect();
      on.forEach(([k, f]) => el.removeEventListener(k, f));
    };
  }, [board, template]);

  return (
    <Device w={board.w} h={board.h} round={board.round} width={width}>
      <img src={picture} alt="" width={board.w} height={board.h} fetchPriority="high" className="absolute inset-0 size-full" />
      <canvas ref={cv} width={board.w} height={board.h} className={`relative block size-full cursor-pointer touch-pan-y select-none transition-opacity duration-300 ${live ? "opacity-100" : "opacity-0"}`} role="img" aria-label="A smart home screen made with Epixo. Tap it to try it." />
    </Device>
  );
}
