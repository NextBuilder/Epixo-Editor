import Link from "@/components/link";
import { ArrowRight, Check, Sparkles, Usb } from "@/components/icons";
import { CodeWindow } from "@/components/code-window";
import { Device } from "@/components/device";

const LINE_UP = [
  { key: "clock", w: 466, h: 466, round: true, width: "w-[33%] sm:w-[19%]" },
  { key: "charger", w: 800, h: 480, width: "w-[62%] sm:w-[36%]" },
  { key: "music", w: 480, h: 480, width: "max-sm:hidden sm:w-[20%]" },
  { key: "settings", w: 320, h: 480, width: "max-sm:hidden sm:w-[13.5%]" },
];

export function Picture({ name, ...d }: { name: string; w: number; h: number; round?: boolean; width: string }) {
  return <Device {...d}><img src={`/home/${name}.webp`} alt="" width={d.w} height={d.h} loading="lazy" className="block size-full" /></Device>;
}

function Tile({ title, text, href, more, wide, children }: { title: string; text: string; href: string; more: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <section className={`card flex flex-col items-center overflow-hidden rounded-[28px] px-6 pt-12 text-center sm:px-10 sm:pt-14 ${wide ? "lg:col-span-2" : ""}`} data-reveal>
      <h2 className={wide ? "t-display" : "t-title"}>{title}</h2>
      <p className="t-lead mt-3 max-w-[30rem]">{text}</p>
      <Link href={href} className="mt-4 inline-flex items-center gap-1 text-[17px] text-signal hover:underline">{more} <ArrowRight size={16} /></Link>
      <div className={`flex w-full flex-1 items-center justify-center pb-12 pt-10 sm:pb-14 ${wide ? "" : "min-h-[280px]"}`}>{children}</div>
    </section>
  );
}

const Mark = ({ ok }: { ok?: boolean }) => <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[12px] font-bold text-white ${ok ? "bg-live" : "bg-[#FF9F0A]"}`}>{ok ? <Check size={12} weight="bold" /> : "!"}</span>;

export function HomeTiles() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
      <Tile wide title="Every shape. Every size." text="LCD, OLED, AMOLED and e-paper, from a tiny module to a large monitor." href="/boards" more="Browse displays">
        <div className="flex w-full max-w-[920px] items-end justify-between" aria-hidden>
          {LINE_UP.map(({ key, width, ...d }) => <div key={key} className={width}><Picture name={key} {...d} width="100%" /></div>)}
        </div>
      </Tile>

      <Tile title="Design with your own AI." text="Connect Claude or ChatGPT, and ask for a screen." href="/connect" more="Connect your AI">
        <div className="flex w-full max-w-[360px] flex-col gap-2.5 text-left text-[15px]" aria-hidden>
          <p className="ml-auto max-w-[85%] rounded-[20px] rounded-br-[6px] bg-signal px-4 py-2.5 text-white">A thermostat for my round display.</p>
          <div className="flex items-end gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#5E5CE6,#BF5AF2)] text-white"><Sparkles size={14} weight="fill" /></span>
            <div className="overflow-hidden rounded-[24px] rounded-bl-[6px] bg-fill p-3.5"><Picture name="thermostat" w={466} h={466} round width="168px" /></div>
          </div>
        </div>
      </Tile>

      <Tile title="Problems, caught early." text="Design Doctor checks every screen while you work." href="/docs/getting-started" more="How it works">
        <ul className="w-full max-w-[360px] divide-y divide-line overflow-hidden rounded-[20px] bg-paper text-left text-[16px]" aria-hidden>
          <li className="flex items-center gap-3 px-5 py-4"><Mark ok />Text fits on every screen</li>
          <li className="flex items-center gap-3 px-5 py-4"><Mark /><span className="flex-1">Button is 32 px tall</span><span className="rounded-full bg-signal-soft px-3 py-0.5 text-[14px] font-medium text-signal">Fix</span></li>
          <li className="flex items-center gap-3 px-5 py-4"><Mark ok />Contrast is easy to read</li>
        </ul>
      </Tile>

      <Tile title="Start with something finished." text="Templates that rebuild themselves for your display." href="/templates" more="See templates">
        <div className="flex w-full max-w-[400px] items-center justify-center gap-6" aria-hidden>
          <Picture name="weather" w={480} h={480} width="50%" />
          <Picture name="lock" w={320} h={480} width="34%" />
        </div>
      </Tile>

      <Tile title="On your board as you design." text="Live Mirror sends every edit over USB." href="/docs/live-mirror" more="Set up Live Mirror">
        <div className="w-full max-w-[340px]" aria-hidden>
          <Picture name="home" w={1024} h={600} width="100%" />
          <div className="mx-auto mt-5 flex w-fit items-center gap-2 text-[14px] text-graphite"><Usb size={17} />Connected</div>
        </div>
      </Tile>
    </div>
  );
}

const ACTIONS = `#include "ui.h"

// Runs when the Fan switch changes
void ui_action_fan(lv_event_t * e)
{
    lv_obj_t * sw = lv_event_get_target(e);
    digitalWrite(FAN_PIN, lv_obj_has_state(sw, LV_STATE_CHECKED));
}

// Show a reading anywhere in your firmware
lv_label_set_text_fmt(ui_Home_Temperature, "%d C", temp);`;

export const FirmwareCode = () => <CodeWindow name="actions.c" code={ACTIONS} />;
