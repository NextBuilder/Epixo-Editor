import type { Metadata } from "next";
import { BoardDirectory } from "@/components/board-directory";
import { BOARDS, BRANDS } from "@/lib/data";

export const metadata: Metadata = {
  title: "Boards",
  description: `Every display board Epixo supports, grouped by maker: ${BRANDS.map(b => b.name).join(", ")}. Resolution, panel, display and touch chips for each.`,
};

export default function BoardsPage() {
  return (
    <div className="wrap pt-12 sm:pt-16">
      <h1 className="t-display">Boards</h1>
      <p className="t-lead mt-3 max-w-2xl">Pick your display. The editor sets up the size, shape and touch for you.</p>
      <BoardDirectory boards={BOARDS.map(({ pins: _pins, src: _src, ...b }) => b)} brands={BRANDS} />
    </div>
  );
}
