"use client";

import editor from "@/data/editor.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type LvBoard = { id?: string; w: number; h: number; round?: boolean; panel?: string; look?: string | null; colours?: string; tint?: string; name?: string; brand?: string };

const WASM = editor.base + "epixo-lvgl.wasm";
let ready: Promise<{ E: any; Engine: any }> | null = null;

function script(src: string) {
  return new Promise<void>((res, rej) => {
    const had = document.querySelector(`script[data-src="${src}"]`) as HTMLScriptElement | null;
    if (had) {
      if (had.dataset.loaded) return res();
      had.addEventListener("load", () => res());
      had.addEventListener("error", () => rej(new Error("load " + src)));
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.dataset.src = src;
    s.onload = () => {
      s.dataset.loaded = "1";
      res();
    };
    s.onerror = () => rej(new Error("load " + src));
    document.head.appendChild(s);
  });
}

export function lvgl() {
  ready ??= Promise.all([script(editor.base + "core.js"), script(editor.base + "engine.js")]).then(() => {
    const g = globalThis as any;
    return { E: g.EpixoCore, Engine: g.EpixoEngine };
  });
  return ready;
}

export async function templateProject(key: string, b: LvBoard) {
  const { E } = await lvgl();
  const p = E.blank({ ...b });
  p.name = key;
  const ss = E.addTemplate(p, key, b.w, b.h, !!b.round);
  p.cur = ss[0].id;
  return p;
}

export async function createEngine(w: number, h: number) {
  const { Engine } = await lvgl();
  return Engine.create(WASM, w, h);
}

// A project from someone else, made safe to draw. Null when it cannot be read.
export async function openedProject(data: unknown) {
  return (await lvgl()).E.cleanProject(data);
}

let shared: any = null;
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const RISE = 1100;

// Lets the readings of a running screen rise to their value.
export async function rise(engine: any, screen: any, frame: (dt: number) => boolean) {
  const { E } = await lvgl();
  let start = 0, last = 0;
  return new Promise<void>(done => {
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / RISE);
      engine.exec(E.riseScript(screen, t));
      if (!frame(last ? Math.min(100, now - last) : 16) || t === 1) return done();
      last = now;
      requestAnimationFrame(step);
    };
    engine.exec(E.riseScript(screen, 0));
    requestAnimationFrame(step);
  });
}

let queue: Promise<unknown> = Promise.resolve();
// Finished renders, keyed by the exact screen script, so a screen seen once draws instantly after.
const done = new Map<string, HTMLCanvasElement>();

// The screen at the size its canvas has on the page. A small display is drawn larger instead of stretched, and the
// picture of a large one is only as big as it is shown, so a page can hold many.
function shown(E: any, canvas: HTMLCanvasElement, project: any, s: any) {
  const want = ((canvas.clientWidth || 320) * Math.min(3, Math.max(2, devicePixelRatio || 1))) / project.board.w;
  const p = E.enlarge({ ...project, screens: [s] }, want), b = p.board, small = Math.min(1, (want * project.board.w) / b.w);
  return { b, script: "X\n" + E.scriptScreen(p, p.screens[0]) + "\nL\t" + E.sid(s.id) + "\n", w: Math.round(b.w * small), h: Math.round(b.h * small) };
}

export function renderStill(canvas: HTMLCanvasElement, project: any, screenIndex = 0) {
  const job = queue.then(async () => {
    const { E } = await lvgl();
    const { b, script, w, h } = shown(E, canvas, project, project.screens[Math.min(screenIndex, project.screens.length - 1)]);
    const key = b.w + "x" + b.h + "@" + w + "|" + script;
    canvas.width = w;
    canvas.height = h;
    const hit = done.get(key);
    if (hit) return void canvas.getContext("2d")!.drawImage(hit, 0, 0);
    shared ??= await createEngine(b.w, b.h);
    await shared.ready(script);
    if (shared.w !== b.w || shared.h !== b.h) shared.init(b.w, b.h);
    shared.exec(script);
    shared.img = null;
    const cx = canvas.getContext("2d")!;
    if (w !== b.w) {
      const full = document.createElement("canvas");
      full.width = b.w;
      full.height = b.h;
      shared.renderTo(full.getContext("2d"), 450);
      cx.imageSmoothingQuality = "high";
      cx.drawImage(full, 0, 0, canvas.width, canvas.height);
      full.width = 0;
    } else shared.renderTo(cx, 450);
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext("2d")!.drawImage(canvas, 0, 0);
    if (done.size > 120) done.delete(done.keys().next().value!);
    done.set(key, copy);
    await new Promise(r => setTimeout(r, 0));
  });
  queue = job.catch(() => undefined);
  return job;
}

// Plays a finished picture once: its readings start low and rise. It stops early when wanted() says no.
export function playStill(canvas: HTMLCanvasElement, project: any, screenIndex: number, wanted: () => boolean) {
  const s = project.screens[Math.min(screenIndex, project.screens.length - 1)];
  if (calm() || project.board.w * project.board.h > 1.1e6) return;
  const job = queue.then(async () => {
    if (!wanted()) return;
    const { E } = await lvgl();
    const { b, script } = shown(E, canvas, project, s), cx = canvas.getContext("2d")!;
    shared ??= await createEngine(b.w, b.h);
    await shared.ready(script);
    if (shared.w !== b.w || shared.h !== b.h) shared.init(b.w, b.h);
    shared.exec(script);
    shared.img = null;
    const full = document.createElement("canvas");
    full.width = b.w;
    full.height = b.h;
    const fx = full.getContext("2d")!;
    const draw = () => {
      cx.imageSmoothingQuality = "high";
      cx.drawImage(full, 0, 0, canvas.width, canvas.height);
    };
    shared.exec(E.riseScript(s, 0));
    shared.renderTo(fx, 1);
    await rise(shared, s, dt => {
      if (shared.tick(dt)) shared.paint(fx);
      draw();
      return wanted();
    });
    shared.exec(E.riseScript(s, 1));
    shared.renderTo(fx, 450);
    draw();
  });
  queue = job.catch(() => undefined);
}
