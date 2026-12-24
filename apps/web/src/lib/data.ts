import core from "@/data/core.json";

export type Board = (typeof core.boards)[number];
export const BOARDS: Board[] = core.boards;
export const TEMPLATES = core.templates;
export const KINDS = core.kinds;
export const WIDGETS = core.widgets;

export const findBoard = (id: string) => BOARDS.find(b => b.id === id) ?? null;

export const BRANDS = Array.from(new Set(BOARDS.map(b => b.brand))).map(name => ({
  name,
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
}));

// Unbranded displays go by what they are, like "0.96 inch OLED".
export const boardName = (b: Board) => (b.brand === "Generic" ? b.name : `${b.brand} ${b.name}`);

export function packName(b: Board) {
  if (!b.pack) return null;
  return b.pack.startsWith("espanel") ? "ESP32_Display_Panel" : "esp32-smartdisplay";
}
