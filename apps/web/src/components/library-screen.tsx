"use client";

import { useEffect, useRef, useState } from "react";
import library from "@/data/library.json";
import { Device } from "./device";

type Demos = {
  memory: WebAssembly.Memory;
  _initialize(): void;
  demo_start(i: number, ms: number): void;
  demo_loop(i: number, ms: number, down: number, x: number, y: number): number;
  demo_pixels(i: number): number;
};
let loading: Promise<Demos> | undefined;
// How far each sketch has come, so it carries on when the page opens again.
const clocks = new Map<number, number>();

function demos() {
  loading ??= (async () => {
    const quiet = { fd_close: () => 0, fd_seek: () => 0, fd_write: () => 0 };
    const { instance } = await WebAssembly.instantiateStreaming(fetch(library.demos), { wasi_snapshot_preview1: quiet });
    const e = instance.exports as unknown as Demos;
    e._initialize();
    return e;
  })().catch(err => { loading = undefined; throw err; });
  return loading;
}

const STEP = 16;

// One of the library's example sketches, running as it does on a board. `size` is about how wide it should be on the page.
export function LibraryScreen({ demo, w, h, round, size, label }: { demo: number; w: number; h: number; round?: boolean; size: number; label: string }) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>(), [sharp, setSharp] = useState(false);

  // Every pixel of the display covers a whole number of pixels here, so nothing blurs.
  useEffect(() => {
    const el = box.current!;
    const fit = () => {
      const rim = round ? 1.09 : 1.052, room = Math.min(size, el.clientWidth / rim), k = devicePixelRatio * room / w;
      setSharp(k >= 1);
      setWidth(k >= 1 ? w * Math.floor(k + 0.02) / devicePixelRatio : room);
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [w, size, round]);

  useEffect(() => {
    const el = cv.current!, ctx = el.getContext("2d")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let e: Demos | undefined, raf = 0, seen = false, dead = false, last = 0, busyUntil = 0, down = 0, downAt = 0, up: ReturnType<typeof setTimeout> | undefined, x = 0, y = 0;

    const step = () => { const t = (clocks.get(demo) ?? 1000) + STEP; clocks.set(demo, t); return e!.demo_loop(demo, t, down, x, y); };
    const paint = () => ctx.putImageData(new ImageData(new Uint8ClampedArray(e!.memory.buffer, e!.demo_pixels(demo), w * h * 4).slice(), w, h), 0, 0);
    const frame = (t: number) => {
      raf = 0;
      let left = Math.min(64, last ? t - last : STEP), changed = 0;
      last = t;
      for (; left > 0; left -= STEP) changed |= step();
      if (changed) paint();
      go();
    };
    const go = () => { if (!raf && e && seen && !dead && !document.hidden && (!calm || down || performance.now() < busyUntil)) raf = requestAnimationFrame(frame); };
    const start = async () => {
      try { e = await demos(); } catch { return; }
      if (dead) return;
      if (!clocks.has(demo)) { clocks.set(demo, 1000); e.demo_start(demo, 1000); }
      // Without motion, show the screen once everything has arrived.
      if (calm) for (let i = 0; i < 150; i++) step(); else step();
      paint();
      go();
    };
    const io = new IntersectionObserver(([n]) => { seen = n.isIntersecting; last = 0; if (seen && !e) start(); else go(); }, { rootMargin: "200px" });
    io.observe(el);
    const at = (ev: PointerEvent) => { const r = el.getBoundingClientRect(); x = Math.floor((ev.clientX - r.left) / r.width * w); y = Math.floor((ev.clientY - r.top) / r.height * h); };
    const press = (ev: PointerEvent) => { clearTimeout(up); at(ev); down = 1; downAt = performance.now(); el.setPointerCapture(ev.pointerId); go(); };
    const move = (ev: PointerEvent) => { if (down) at(ev); };
    // A quick tap still lasts long enough for the sketch to see it.
    const lift = () => { clearTimeout(up); up = setTimeout(() => { down = 0; busyUntil = performance.now() + 1500; go(); }, Math.max(0, 70 - (performance.now() - downAt))); };
    const wake = () => { last = 0; go(); };
    el.addEventListener("pointerdown", press);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", lift);
    el.addEventListener("pointercancel", lift);
    document.addEventListener("visibilitychange", wake);
    return () => {
      dead = true;
      clearTimeout(up);
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      for (const [n, f] of [["pointerdown", press], ["pointermove", move], ["pointerup", lift], ["pointercancel", lift]] as const) el.removeEventListener(n, f);
    };
  }, [demo, w, h]);

  const rim = round ? 0.09 : 0.052;
  return (
    <div ref={box} className="flex w-full justify-center">
      <Device w={w} h={h} round={round} width={width ? width * (1 + rim) : `min(100%, ${size * (1 + rim)}px)`} style={{ padding: width ? width * rim / 2 : undefined }}>
        <canvas ref={cv} width={w} height={h} role="img" aria-label={label} className="block size-full cursor-pointer touch-pan-y" style={{ imageRendering: sharp ? "pixelated" : "auto" }} />
      </Device>
    </div>
  );
}
