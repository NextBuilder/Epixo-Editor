import core from "@/data/core.json";

export type Board = (typeof core.boards)[number];
export const BOARDS: Board[] = core.boards;
export const VERIFY = core.verify as Record<string, { label: string; note: string }>;
export const TEMPLATES = core.templates;
export const WIDGETS = core.widgets;

export const findBoard = (id: string) => BOARDS.find(b => b.id === id) ?? null;

export const BRANDS = Array.from(new Set(BOARDS.map(b => b.brand))).map(name => ({
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  count: BOARDS.filter(b => b.brand === name).length,
}));

export const verifiedCount = BOARDS.filter(b => b.v !== "spec").length;

export function packName(b: Board) {
  if (!b.pack) return null;
  return b.pack.startsWith("espanel") ? "ESP32_Display_Panel" : "esp32-smartdisplay";
}
