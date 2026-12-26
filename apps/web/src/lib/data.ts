import core from "@/data/core.json";

export type Board = (typeof core.boards)[number];
export const BOARDS: Board[] = core.boards;
export const TEMPLATES = core.templates;
export const KINDS = core.kinds;
export const WIDGETS = core.widgets;

export const findBoard = (id: string) => BOARDS.find(b => b.id === id) ?? null;

// The kinds a visitor can narrow a list of projects to. A project can be of more than one kind.
export const SCREEN_KINDS = ["Colour", "AMOLED", "Round", "Wide", "OLED", "E-paper"];
export function screenKinds(p: { board_id: string | null; w: number; h: number; round: number }) {
  const b = p.board_id ? findBoard(p.board_id) : null, text = b ? `${b.name} ${b.panel ?? ""} ${b.kinds.join(" ")}`.toLowerCase() : "";
  const amoled = text.includes("amoled"), paper = /e-?paper|\be6\b/.test(text), oled = !amoled && text.includes("oled");
  return SCREEN_KINDS.filter((_, i) => [!paper && !oled, amoled, !!p.round, p.w / p.h >= 2.4 || p.h / p.w >= 2.4, oled, paper][i]);
}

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
