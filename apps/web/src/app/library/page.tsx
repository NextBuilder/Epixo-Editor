import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Link from "@/components/link";
import { ArrowRight } from "@/components/icons";
import { LibraryInstall } from "@/components/library-install";
import { CodeWindow } from "@/components/code-window";
import { LibraryScreen } from "@/components/library-screen";
import library from "@/data/library.json";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Epixo library",
  description: "A graphics library for Arduino, PlatformIO and ESP-IDF. Components, fonts, icons and animation for LCD, AMOLED, OLED and e-paper displays, on ESP32, ESP8266, Raspberry Pi Pico, STM32 and more.",
};

const SOURCE = "https://github.com/NextBuilder/Epixo-Editor/tree/main/libraries/Epixo";
const SKETCH = `#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>

epx::SpiBus bus(5, 16, 17);        // CS, DC, RST
epx::ST7789 display(bus, 240, 280);
epx::Screen<> screen(display, epx::lightTheme(
    epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Gauge gauge(home, 40, 60, 160);
epx::Number watts(home, 60, 110, 120, 60, "W");

void setup() { screen.begin(); }

void loop() {
  int value = analogRead(A0) / 41;
  gauge.set(value);
  watts.set(value);
  screen.update();
}`;
const FACTS = [
  ["Components", "43, from buttons, sliders and charts to charging ports, a keyboard and QR codes"],
  ["Fonts", "30 families in up to six weights, sharp at every size, in nine scripts"],
  ["Icons", "1,431 icons, and 77 that were drawn to move"],
  ["Movement", "Springs, keyframes, timelines and page transitions"],
  ["Drawing", "Smooth shapes, curves, gradients, transparency, shadows, glow and layers"],
  ["Displays", "LCD, AMOLED, OLED and e-paper, or on top of TFT_eSPI, LovyanGFX, U8g2, GxEPD2 and Adafruit GFX"],
  ["Boards", "ESP32 family, ESP8266, Raspberry Pi Pico, STM32 and Arduino Mega"],
  ["Memory", "From 2 KB on an Arduino Mega to about 64 KB on an ESP32"],
] as const;

function Tile({ name, text, className = "", children }: { name: string; text: string; className?: string; children: ReactNode }) {
  return (
    <div className={`stage flex flex-col items-center px-5 pb-14 pt-12 text-center sm:pb-16 ${className}`} data-reveal>
      <h2 className="t-name">{name}</h2>
      <p className="mt-2 max-w-[27rem] !text-balance text-[17px] text-graphite">{text}</p>
      <div className="my-auto flex w-full justify-center pt-11">{children}</div>
    </div>
  );
}

export default function LibraryPage() {
  return (
    <>
      <section className="wrap pt-16 text-center sm:pt-24">
        <h1 className="t-hero mx-auto max-w-[14ch]">Big graphics for small displays.</h1>
        <p className="t-lead mx-auto mt-5 max-w-[33rem]">The Epixo library brings smooth gauges, sharp type and real motion to your own sketches.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="/library/Epixo.zip" download className="btn btn-primary btn-lg">Download</a>
          <a href={`${SOURCE}#readme`} className="btn btn-link btn-lg inline-flex items-center gap-1">Read the guide <ArrowRight size={17} /></a>
        </div>
        <p className="mt-4 text-[13px] text-mist">Version {library.version}, {library.size}</p>
        <div className="mt-16 grid grid-cols-[minmax(0,1fr)] items-center gap-x-14 gap-y-16 sm:mt-24 lg:grid-cols-[minmax(0,410fr)_minmax(0,246fr)_minmax(0,370fr)]">
          <div className="order-2 lg:order-1"><LibraryScreen demo={0} w={320} h={240} size={410} label="A desk charger that shows the power of each port" /></div>
          <div className="order-1 lg:order-2"><LibraryScreen demo={7} w={172} h={320} size={246} label="A power bank that shows its charge, each port and its temperature" /></div>
          <div className="order-3"><LibraryScreen round demo={1} w={466} h={466} size={370} label="A watch face with activity rings" /></div>
        </div>
        <p className="mt-16 text-[14px] text-mist sm:mt-20">Running live. Tap the tall screen to turn its pages.</p>
      </section>

      <section className="wrap grid grid-cols-[minmax(0,1fr)] gap-5 pt-20 sm:pt-28 lg:grid-cols-2">
        <Tile name="Made to be turned" text="Knobs, gestures and springs, on round displays too.">
          <LibraryScreen round demo={2} w={240} h={240} size={360} label="A round thermostat you can turn" />
        </Tile>
        <Tile name="Made to be touched" text="Pages, tabs, lists and switches that move under your finger.">
          <LibraryScreen demo={3} w={240} h={320} size={330} label="A smart home panel with three pages" />
        </Tile>
        <Tile className="lg:row-span-2" name="Live data" text="Send a number. Charts and digits glide to it.">
          <LibraryScreen demo={4} w={240} h={320} size={420} label="A weather station with a temperature chart" />
        </Tile>
        <Tile name="OLED" text="Pixel fonts and crisp shapes on 128 by 64.">
          <div className="w-full px-4"><LibraryScreen mono className="lcd-oled" demo={5} w={128} h={64} size={384} label="A greenhouse monitor on a small OLED" /></div>
        </Tile>
        <Tile name="E-paper" text="Draws only what changed, and cleans the panel when needed.">
          <LibraryScreen mono className="lcd-paper" demo={6} w={296} h={128} size={444} label="A bedroom climate display on e-paper" />
        </Tile>
      </section>

      <section className="pt-28 sm:pt-40">
        <div className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
          <div data-reveal>
            <h2 className="t-display max-w-[14ch]">A whole sketch in 20 lines.</h2>
            <p className="t-lead mt-5 max-w-md">Name the display, place what you need, and set values. Only the pixels that changed travel to the panel.</p>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed">Prefer to draw it? The editor exports your design as a sketch for this library.</p>
            <a href="/editor" className="mt-8 inline-flex items-center gap-1 text-[17px] text-signal hover:underline">Open the editor <ArrowRight size={16} /></a>
          </div>
          <div data-reveal style={{ "--i": 1 } as CSSProperties}><CodeWindow name="sketch.ino" code={SKETCH} /></div>
        </div>
      </section>

      <section className="wrap-narrow pt-24 sm:pt-32" data-reveal>
        <h2 className="t-display text-center">What is inside.</h2>
        <dl className="mt-10">
          {FACTS.map(([name, text]) => (
            <div key={name} className="grid gap-1 py-5 shadow-[inset_0_0.5px_0_var(--color-line-strong)] sm:grid-cols-[11rem_1fr] sm:gap-6">
              <dt className="text-[17px] font-semibold tracking-[-0.02em]">{name}</dt>
              <dd className="text-[17px] leading-snug text-graphite">{text}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-3 text-[17px] text-signal">
          {[["components", "Components"], ["displays", "Displays and wiring"], ["motion", "Movement"], ["memory", "Memory"]].map(([f, n]) => <a key={f} href={`${SOURCE}/docs/${f}.md`} className="hover:underline">{n}</a>)}
        </div>
      </section>

      <section className="wrap pt-24 text-center sm:pt-32" id="install" data-reveal>
        <h2 className="t-display">Add it to your project.</h2>
        <div className="mt-8"><LibraryInstall site={SITE} /></div>
        <p className="mt-10 text-[15px] text-graphite">Not sure about your display? <Link href="/boards" className="text-signal hover:underline">Look it up</Link>.</p>
      </section>
    </>
  );
}
