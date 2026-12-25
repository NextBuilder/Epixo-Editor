import type { Board } from "./data";

export type BoardRow = Omit<Board, "pins" | "src">;

export const pixels = (b: { w: number; h: number; full: string }) => b.full || `${b.w} × ${b.h}`;

// Every word has to start a word in the display's details, so "oled" leaves AMOLED out. Numbers match anywhere, and
// sizes match either way round. The editor has the same search in core.js.
export function boardMatches(b: BoardRow, query: string) {
  const words = query.toLowerCase().replace(/(\d)\s*[×x*]\s*(\d)/g, "$1x$2").split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const all = [b.brand, b.name, b.id.startsWith("sunton-") && "cyd cheap yellow display", b.chip, b.lcd, b.tp, `${b.w}x${b.h}`, `${b.h}x${b.w}`, b.full.replace(" × ", "x"), b.size, b.panel, b.round && "round", b.touch && "touch", b.group, b.panel === "E-paper" && "epaper e-ink eink"].join(" ").toLowerCase();
  const starts = " " + all.replace(/[^a-z0-9]+/g, " ");
  return words.every(w => (/\d/.test(w) ? all.includes(w) : starts.includes(" " + w.replace(/[^a-z0-9]+/g, " "))));
}

// Rows by brand, then by kind, in the order of the list.
export function byBrand(rows: BoardRow[]) {
  const brands = new Map<string, Map<string, BoardRow[]>>();
  for (const b of rows) {
    const kinds = brands.get(b.brand) ?? new Map<string, BoardRow[]>();
    kinds.set(b.group, [...(kinds.get(b.group) ?? []), b]);
    brands.set(b.brand, kinds);
  }
  return [...brands].map(([brand, kinds]) => ({ brand, kinds: [...kinds] }));
}
