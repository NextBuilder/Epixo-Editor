"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Provider } from "@/lib/access";
import { PROVIDER_MARK } from "./provider-mark";

const CodeForm = dynamic(() => import("./admin/kit").then(m => m.CodeForm));
export type Method = { id: Provider; label: string; linked: boolean; fixed: boolean };

const SAYS: Record<string, [text: string, ok?: boolean]> = {
  done: ["Linked. You can sign in with it from now on.", true],
  taken: ["That account already belongs to someone on Epixo, so it cannot be linked here."],
  again: ["That took too long. Sign in again, then link it."],
  cancelled: ["Nothing was linked."],
  failed: ["Linking did not finish. Try again."],
};

export function SignInMethods({ methods, result, number }: { methods: Method[]; result?: string; number?: string }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [need, setNeed] = useState<"" | "sign-in" | "two-factor">(""), [wanted, setWanted] = useState<Method | null>(null), [sure, setSure] = useState<Provider | null>(null);
  const router = useRouter(), said = result ? SAYS[result] : undefined;
  const change = async (m: Method) => {
    setBusy(true); setErr(""); setSure(null); setWanted(m);
    const r = await fetch(`/api/me/sign-in/${m.id}`, { method: m.linked ? "DELETE" : "POST" }).catch(() => null);
    const j = ((await r?.json().catch(() => null)) ?? {}) as { url?: string; error?: string; code?: "sign-in" | "two-factor" };
    setNeed(j.code ?? "");
    if (r?.ok && j.url) { location.href = j.url; return; }
    setBusy(false);
    if (!r?.ok) { if (!j.code) setErr(j.error ?? "Something went wrong. Try again."); }
    else router.replace("/settings", { scroll: false });
  };
  return (
    <section id="sign-in" className="scroll-mt-24">
      <h3 className="group-title font-sans tracking-normal">Sign-in methods</h3>
      <div className="inset-group">
        {methods.map(m => (
          <div key={m.id} className="row py-2">
            {PROVIDER_MARK[m.id]}
            <span className="flex-1 text-[16px]">{m.label}</span>
            {m.linked && <span className="text-[14px] text-mist">Linked</span>}
            {!m.linked ? <button className="btn btn-quiet btn-sm" disabled={busy} onClick={() => change(m)} aria-label={`Link ${m.label}`}>Link</button>
              : !m.fixed && <button className={`btn btn-sm ${sure === m.id ? "bg-danger text-white" : "btn-quiet"}`} disabled={busy} onClick={() => (sure === m.id ? change(m) : setSure(m.id))} aria-label={`${sure === m.id ? "Confirm: unlink" : "Unlink"} ${m.label}`}>{sure === m.id ? "Unlink now" : "Unlink"}</button>}
          </div>
        ))}
        {need === "sign-in" && (
          <div className="rise flex flex-wrap items-center gap-3 px-4 py-4">
            <p className="min-w-[200px] flex-1 text-[15px] text-graphite">To keep your account safe, sign in again first. Then you have ten minutes to change this.</p>
            <button className="btn btn-primary btn-sm" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/login?next=/settings"; }}>Sign in again</button>
          </div>
        )}
        {need === "two-factor" && <div className="rise px-4 py-6"><CodeForm onDone={() => { if (wanted) change(wanted); }} /></div>}
      </div>
      {number && <p className="mt-3 rounded-2xl bg-amber-soft px-4 py-3 text-[15px] text-amber">This Google account cannot open the owner account yet. Its number is <b className="select-all tabular-nums">{number}</b>. Add it to the site’s settings as OWNER_GOOGLE_ID and publish, then link it again.</p>}
      {said && !number && !need && !err && <p className={`group-note ${said[1] ? "text-live" : "text-danger"}`} role="status">{said[0]}</p>}
      {err && <p className="group-note text-danger" role="alert">{err}</p>}
      <p className="group-note">Any linked account opens the same Epixo account. Only you can link one, and Epixo never joins two accounts together.</p>
    </section>
  );
}
