"use client";

import { useState } from "react";
import library from "@/data/library.json";

const ZIP = "/library/Epixo.zip";
const WAYS = [
  ["Arduino IDE", ["Download Epixo.zip.", "Choose Sketch, Include Library, Add .ZIP Library.", "Open File, Examples, Epixo, Hello and set your pins."]],
  ["PlatformIO", ["Add the line below to platformio.ini.", "Build. PlatformIO downloads the library for you."]],
  ["ESP-IDF", ["Unpack Epixo.zip into the components folder of your project.", "Start from extras/esp-idf-example inside it."]],
] as const;

export function LibraryInstall({ site }: { site: string }) {
  const [way, setWay] = useState(0);
  const line = `lib_deps = ${site}${ZIP}`;
  return (
    <div>
      <div className="flex justify-center">
        <div className="seg" role="group" aria-label="Your tool">
          {WAYS.map(([name], i) => <button key={name} data-on={i === way} aria-pressed={i === way} onClick={() => setWay(i)}>{name}</button>)}
        </div>
      </div>
      <ol key={way} className="rise card mx-auto mt-6 max-w-xl px-6 py-2 text-left">
        {WAYS[way][1].map((s, i) => (
          <li key={s} className="flex gap-4 py-4 text-[17px] leading-snug [&+&]:shadow-[inset_0_0.5px_0_var(--color-line)]">
            <span className="w-4 shrink-0 text-mist">{i + 1}</span><span>{s}</span>
          </li>
        ))}
      </ol>
      {way === 1
        ? <pre className="mx-auto mt-4 max-w-xl overflow-x-auto rounded-2xl bg-fill px-5 py-4 text-left font-mono text-[13px]"><code>{line}</code></pre>
        : <a href={ZIP} download className="btn btn-primary mt-6">Download, {library.size}</a>}
    </div>
  );
}
