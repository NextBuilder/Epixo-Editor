"use client";

import { useState } from "react";
import { renderSVG } from "uqr";
import { Check, Copy, Download } from "@/components/icons";
import { CodeForm, Oops, post } from "./kit";

export function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = `Epixo recovery codes. Each works once.\n\n${codes.join("\n")}\n`;
  return (
    <div className="text-left">
      <p className="text-center text-[16px] text-graphite">Keep these somewhere safe. Each one gets you in once if you lose your phone. They are not shown again.</p>
      <ul className="card mt-6 grid grid-cols-2 gap-y-3 p-6 text-center font-mono text-[15px]">{codes.map(c => <li key={c}>{c}</li>)}</ul>
      <div className="mt-4 flex justify-center gap-2">
        <button className="btn btn-quiet btn-sm" onClick={async () => { await navigator.clipboard.writeText(text); setCopied(true); }}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied" : "Copy"}</button>
        <a className="btn btn-quiet btn-sm" download="epixo-recovery-codes.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`}><Download size={15} />Download</a>
      </div>
      <button className="btn btn-primary mt-6 w-full" onClick={onDone}>I have saved them</button>
    </div>
  );
}

export function TwoFactorGate({ on, recent }: { on: boolean; recent: boolean }) {
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [again, setAgain] = useState(!recent);
  const [err, setErr] = useState("");
  const enter = () => { location.href = "/admin"; };
  if (codes) return <div className="mt-5"><RecoveryCodes codes={codes} onDone={enter} /></div>;
  if (on) return <div className="mt-3"><CodeForm onDone={enter} /></div>;
  if (again)
    return (
      <>
        <p className="mt-3 text-[17px] text-graphite">Two-factor is set up right after signing in. Sign in once more to start.</p>
        <button className="btn btn-primary mt-7 w-full" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/login?next=/admin"; }}>Sign in again</button>
      </>
    );
  if (setup)
    return (
      <>
        <p className="mt-3 text-[17px] text-graphite">Scan this with an authenticator app, such as Google Authenticator, 1Password or Apple Passwords.</p>
        <div className="mx-auto mt-6 w-[212px] rounded-[22px] bg-white p-4 shadow-[var(--shadow-card)] [&_svg]:block [&_svg]:w-full" role="img" aria-label="Setup code to scan" dangerouslySetInnerHTML={{ __html: renderSVG(setup.uri, { border: 1 }) }} />
        <p className="mt-4 text-[13px] text-mist">Or type this key</p>
        <p className="mb-6 mt-1 break-all font-mono text-[14px]">{setup.secret.match(/.{4}/g)!.join(" ")}</p>
        <CodeForm step="confirm" label="Turn on" recovery={false} onDone={j => setCodes(j.codes as string[])} />
      </>
    );
  return (
    <>
      <p className="mt-3 text-[17px] text-graphite">Opening the dashboard takes your sign-in and a code from your phone, so a stolen password is not enough.</p>
      <button className="btn btn-primary mt-7 w-full" onClick={async () => {
        const r = await post("/api/admin/two-factor", "POST", { step: "start" });
        if (r.ok) setSetup(r.j as unknown as { secret: string; uri: string });
        else if (r.j.code === "sign-in") setAgain(true);
        else setErr(r.j.error ?? "Try again.");
      }}>Set up two-factor</button>
      <Oops>{err}</Oops>
    </>
  );
}
