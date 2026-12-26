import type { ReactNode } from "react";
import { LibraryScreen } from "./library-screen";

// Products of our own design, drawn in CSS (`.pd-*` in globals.css), each with a live example sketch behind its glass.

export function PowerBank() {
  return (
    <div className="pd pd-bank">
      <div className="pd-ports" aria-hidden><i className="c" /><i className="c" /><i className="a" /></div>
      <div className="pd-body">
        <div className="pd-glass"><LibraryScreen bare demo={7} w={172} h={320} size={215} label="A power bank that shows its charge, each port and its temperature" /></div>
        <span className="pd-mark" aria-hidden>Epixo</span>
      </div>
      <i className="pd-key" aria-hidden />
    </div>
  );
}

export function DeskCharger() {
  return (
    <div className="pd pd-desk">
      <div className="pd-body">
        <div className="pd-glass"><LibraryScreen bare demo={0} w={320} h={240} size={284} label="A desk charger that shows the power of each port" /></div>
        <div className="pd-sockets" aria-hidden><i className="c" /><i className="c" /><i className="c" /><i className="a" /></div>
      </div>
    </div>
  );
}

export function Watch() {
  return (
    <div className="pd pd-watch">
      <i className="pd-strap" aria-hidden /><i className="pd-strap b" aria-hidden />
      <i className="pd-crown" aria-hidden />
      <div className="pd-body"><LibraryScreen bare round demo={1} w={466} h={466} size={256} label="A watch face with activity rings" /></div>
    </div>
  );
}

export function WallDial() {
  return <div className="pd pd-dial"><div className="pd-body"><LibraryScreen bare round demo={2} w={240} h={240} size={250} label="A round thermostat you can turn" /></div></div>;
}

export function Panel({ children, tone, width }: { children: ReactNode; tone?: "white"; width: number }) {
  return <div className={`pd pd-panel ${tone ?? ""}`} style={{ width: width + 26 }}><div className="pd-body">{children}</div></div>;
}
