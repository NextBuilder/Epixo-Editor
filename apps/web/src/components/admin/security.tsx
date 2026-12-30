"use client";

import { useState } from "react";
import { MonitorSmartphone } from "@/components/icons";
import { Ago } from "../ago";
import { RecoveryCodes } from "./two-factor";
import { CodeForm, Oops, Sheet, Sure, post, useAct } from "./kit";

export type SessionRow = { id: string; here: number; handle: string; name: string; agent: string; place: string; created_at: number; seen_at: number };

const device = (a: string) => {
  const app = /Edg\//.test(a) ? "Edge" : /OPR\//.test(a) ? "Opera" : /Firefox\//.test(a) ? "Firefox" : /Chrome\//.test(a) ? "Chrome" : /Safari\//.test(a) ? "Safari" : "Browser";
  const on = /iPhone/.test(a) ? "iPhone" : /iPad/.test(a) ? "iPad" : /Android/.test(a) ? "Android" : /Mac OS/.test(a) ? "Mac" : /Windows/.test(a) ? "Windows" : /Linux/.test(a) ? "Linux" : "";
  return on ? `${app} on ${on}` : app;
};

export function MySecurity({ left }: { left: number }) {
  const [codes, setCodes] = useState<string[] | null>(null), [ask, setAsk] = useState(false), [err, setErr] = useState(""), { act, busy } = useAct();
  const fresh = async () => {
    const r = await post("/api/admin/two-factor", "POST", { step: "codes" });
    if (r.ok) { setAsk(false); setCodes(r.j.codes as string[]); }
    else if (r.j.code === "two-factor") setAsk(true);
    else setErr(r.j.error ?? "Try again.");
  };
  return (
    <section className="mt-6">
      <div className="inset-group">
        <div className="row flex-wrap py-3"><span className="min-w-[180px] flex-1 text-[16px]">Two-factor</span><span className="tag tag-live">On</span><Sure label="Move to another phone" sure="Turn off and set up again" disabled={busy} onYes={() => act("/api/admin/two-factor", "DELETE", undefined, () => { location.href = "/admin/verify"; })} /></div>
        <div className="row flex-wrap py-3"><span className="min-w-[180px] flex-1 text-[16px]">Recovery codes<span className={`block text-[13px] ${left < 3 ? "text-amber" : "text-mist"}`}>{left} of 10 left</span></span><button className="btn btn-quiet btn-sm" onClick={fresh}>Make new ones</button></div>
      </div>
      <Oops>{err}</Oops>
      {ask && <Sheet title="Confirm it is you" onClose={() => setAsk(false)}><CodeForm onDone={fresh} /></Sheet>}
      {codes && <Sheet title="Your new recovery codes" onClose={() => setCodes(null)}><RecoveryCodes codes={codes} onDone={() => location.reload()} /></Sheet>}
    </section>
  );
}

export function Sessions({ list, owner }: { list: SessionRow[]; owner: boolean }) {
  const { act, busy, err } = useAct();
  return (
    <section className="mt-8">
      <h2 className="group-title font-sans tracking-normal">{owner ? "Signed-in browsers, yours and your admins'" : "Your signed-in browsers"}</h2>
      <ul className="inset-group">
        {list.map(s => (
          <li key={s.id} className="flex items-center gap-3.5 px-4 py-3">
            <MonitorSmartphone size={22} className="shrink-0 text-graphite" />
            <span className="min-w-0 flex-1"><span className="block truncate text-[15px]">{device(s.agent)}</span><span className="block truncate text-[13px] text-mist">{[`@${s.handle}`, s.place].filter(Boolean).join(", ")}{!!s.seen_at && <>, <Ago at={s.seen_at} small /></>}</span></span>
            {s.here ? <span className="tag tag-live">This one</span> : owner && <Sure label="Sign out" sure="Sign out now" disabled={busy} onYes={() => act(`/api/admin/sessions/${s.id}`, "DELETE")} />}
          </li>
        ))}
      </ul>
      <Oops>{err}</Oops>
    </section>
  );
}
