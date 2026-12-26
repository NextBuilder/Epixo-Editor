"use client";

import { useEffect, useRef, useState } from "react";
import library from "@/data/library.json";
import { Device } from "./device";

type Demos = {
  memory: WebAssembly.Memory;
  _initialize(): void;
  demo_start(i: number, ms: number): void;
  demo_size(i: number, w: number): void;
  demo_loop(i: number, ms: number, down: number, x: number, y: number): number;
  demo_pixels(i: number): number;
  demo_width(i: number): number;
  demo_height(i: number): number;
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

const STEP = 16, MOST = 1100;

type Props = { demo: number; w: number; h: number; round?: boolean; mono?: boolean; bare?: boolean; size: number; label: string };

// One of the library's example sketches, running as it does on a board. `size` is about how wide it should be on the page.
// Colour screens are drawn with every pixel the visitor's screen has. Displays of one colour (`mono`) keep their own pixels,
// each covering a whole number of pixels here. Either way nothing is stretched, so nothing blurs.
export function LibraryScreen({ demo, w, h, round, mono, bare, size, label }: Props) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), pixels = useRef(w), resized = useRef(() => {});
  const [width, setWidth] = useState<number>();

  useEffect(() => {
    const el = box.current!;
    const fit = () => {
      const dpr = devicePixelRatio, room = Math.min(size, el.clientWidth / (bare ? 1 : round ? 1.09 : 1.052)), most = Math.floor(room * dpr + 0.02);
      const px = mono ? w * Math.max(1, Math.floor(most / w)) : Math.min(MOST, most);
      pixels.current = mono ? w : px;
      setWidth(mono && most < w ? room : mono || px == most ? px / dpr : room);
      resized.current();
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    addEventListener("resize", fit);
    return () => { watch.disconnect(); removeEventListener("resize", fit); };
  }, [w, size, round, mono, bare]);

  useEffect(() => {
    const el = cv.current!, ctx = el.getContext("2d")!, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let e: Demos | undefined, raf = 0, seen = false, dead = false, last = 0, busyUntil = 0, down = 0, downAt = 0, up: ReturnType<typeof setTimeout> | undefined, x = 0, y = 0;

    const step = () => { const t = (clocks.get(demo) ?? 1000) + STEP; clocks.set(demo, t); return e!.demo_loop(demo, t, down, x, y); };
    const paint = () => {
      const W = e!.demo_width(demo), H = e!.demo_height(demo);
      if (el.width != W || el.height != H) { el.width = W; el.height = H; }
      ctx.putImageData(new ImageData(new Uint8ClampedArray(e!.memory.buffer, e!.demo_pixels(demo), W * H * 4).slice(), W, H), 0, 0);
    };
    const fit = () => {
      if (!e || !clocks.has(demo) || e.demo_width(demo) == pixels.current) return;
      e.demo_size(demo, pixels.current);
      step();
      paint();
    };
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
      fit();
      // Without motion, show the screen once everything has arrived.
      if (calm) for (let i = 0; i < 150; i++) step(); else step();
      paint();
      go();
    };
    resized.current = fit;
    const io = new IntersectionObserver(([n]) => { seen = n.isIntersecting; last = 0; if (seen && !e) start(); else go(); }, { rootMargin: "200px" });
    io.observe(el);
    const at = (ev: PointerEvent) => { const r = el.getBoundingClientRect(); x = Math.floor((ev.clientX - r.left) / r.width * el.width); y = Math.floor((ev.clientY - r.top) / r.height * el.height); };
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
      resized.current = () => {};
      clearTimeout(up);
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      for (const [n, f] of [["pointerdown", press], ["pointermove", move], ["pointerup", lift], ["pointercancel", lift]] as const) el.removeEventListener(n, f);
    };
  }, [demo, w, h]);

  const rim = round ? 0.09 : 0.052;
  const screen = <canvas ref={cv} width={w} height={h} role="img" aria-label={label} className="block size-full cursor-pointer touch-pan-y" style={{ imageRendering: mono ? "pixelated" : undefined }} />;
  return (
    <div ref={box} className="flex w-full justify-center">
      {bare ? <div className={`overflow-hidden bg-black ${round ? "rounded-full" : ""}`} style={{ width: width ?? "100%", aspectRatio: w / h }}>{screen}</div> : (
        <Device w={w} h={h} round={round} width={width ? width * (1 + rim) : `min(100%, ${size * (1 + rim)}px)`} style={{ padding: width ? width * rim / 2 : undefined }}>{screen}</Device>
      )}
    </div>
  );
}
