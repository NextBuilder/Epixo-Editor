import type { Metadata } from "next";
import { Check } from "@/components/icons";
import { Waitlist } from "@/components/waitlist";

export const metadata: Metadata = { title: "Pricing", description: "Epixo is free to use. Epixo Editor Pro, with AI design built in, is on the way." };

const FREE = ["The full editor on real LVGL", "Every display, and any custom size", "Every export, including board packs", "Live Mirror over USB", "Up to 500 saved projects", "Teams and shared libraries", "Community, profiles and hiring", "Earlier versions of your projects", "Your own AI app, connected over MCP"];
const PRO = ["Everything in Free", "AI design built into the editor", "Whole apps from a description", "Screens from a photo or a sketch", "Priority help with new displays"];

export default function Pricing() {
  return (
    <div className="wrap pt-12 sm:pt-16">
      <div className="text-center">
        <h1 className="t-display">Pricing</h1>
        <p className="t-lead mx-auto mt-3 max-w-xl">Designing and exporting is free, and will stay free.</p>
      </div>
      <div className="mx-auto mt-12 grid max-w-[900px] grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2">
        <section className="card p-8">
          <h2 className="text-[22px]">Free</h2>
          <p className="mt-6 font-display text-[40px] font-semibold leading-[48px] tracking-tight">$0</p>
          <a href="/editor" className="btn btn-primary btn-lg mt-8 w-full">Open the editor</a>
          <ul className="mt-8 space-y-3">
            {FREE.map(f => <li key={f} className="flex gap-3 text-[15px]"><Check size={18} strokeWidth={2.4} className="mt-0.5 shrink-0 text-signal" />{f}</li>)}
          </ul>
        </section>
        <section className="rounded-[22px] bg-[#1D1D1F] p-8 text-[#F5F5F7] shadow-[var(--shadow-card)]">
          <h2 className="text-[22px]">Epixo Editor Pro</h2>
          <p className="mt-6 font-display text-[40px] font-semibold leading-[48px] tracking-tight text-white/45">Coming soon</p>
          <Waitlist />
          <ul className="mt-8 space-y-3">
            {PRO.map(f => <li key={f} className="flex gap-3 text-[15px] text-white/85"><Check size={18} strokeWidth={2.4} className="mt-0.5 shrink-0 text-[#2997FF]" />{f}</li>)}
          </ul>
        </section>
      </div>
      <p className="mt-8 text-center text-[13px] text-mist">Pro features and price are not final. We email the list once, when it opens.</p>
    </div>
  );
}
