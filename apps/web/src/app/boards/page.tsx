import type { Metadata } from "next";
import { BoardDirectory } from "@/components/board-directory";
import { BOARDS, BRANDS, KINDS } from "@/lib/data";

export const metadata: Metadata = {
  title: "Displays",
  description: `Every display and board in Epixo, by brand: ${BRANDS.map(b => b.name).join(", ")}. LCD, OLED, AMOLED, e-paper, Raspberry Pi and HDMI, with the size, panel and driver of each.`,
};

export default function BoardsPage() {
  return (
    <div className="wrap pt-12 sm:pt-16">
      <h1 className="t-display">Displays</h1>
      <p className="t-lead mt-3 max-w-2xl">Find yours and start designing. Its size, shape and touch are set up for you.</p>
      <BoardDirectory boards={BOARDS.map(({ pins: _pins, src: _src, ...b }) => b)} kinds={KINDS} />
    </div>
  );
}
