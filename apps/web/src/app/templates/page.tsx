import type { Metadata } from "next";
import { TemplateGallery } from "@/components/template-gallery";
import { BOARDS, KINDS, TEMPLATES } from "@/lib/data";

export const metadata: Metadata = {
  title: "Templates",
  description: "LVGL screen templates that lay themselves out for any display, round or rectangular, in full colour or on e-paper. Smart home, thermostat, power bank, clock, weather, music, activity rings, energy, settings and keypad.",
};

const ROWS = BOARDS.map(({ pins: _pins, src: _src, ...b }) => b);

export default function TemplatesPage() {
  return (
    <div className="wrap pt-12 sm:pt-16">
      <h1 className="t-display">Templates</h1>
      <p className="t-lead mt-3 max-w-xl">Finished screens that rebuild themselves for any display.</p>
      <TemplateGallery templates={TEMPLATES} kinds={KINDS} all={ROWS} />
    </div>
  );
}
