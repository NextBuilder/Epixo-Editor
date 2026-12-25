"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "@/components/icons";

type Answer = Record<string, unknown> & { error?: string; code?: string };
export async function post(url: string, method: string, body?: unknown): Promise<{ ok: boolean; status: number; j: Answer }> {
  try {
    const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { ok: r.ok, status: r.status, j: (await r.json().catch(() => ({}))) as Answer };
  } catch {
    return { ok: false, status: 0, j: { error: "No connection. Check your internet and try again." } };
  }
}

type Kit = { send: (url: string, method: string, body?: unknown) => Promise<string | null>; save: (url: string) => Promise<string | null> };
const Ctx = createContext<Kit>(null!);
export const useKit = () => useContext(Ctx);

// Sends changes. When the server wants a fresh two-factor code first, it is asked for here and the change is sent again.
export function AdminKit({ children }: { children: React.ReactNode }) {
  const [ask, setAsk] = useState<((ok: boolean) => void) | null>(null);
  const router = useRouter();
  const code = useCallback(() => new Promise<boolean>(done => setAsk(() => (ok: boolean) => { setAsk(null); done(ok); })), []);
  const send = useCallback<Kit["send"]>(async (url, method, body) => {
    let r = await post(url, method, body);
    if (!r.ok && r.j.code === "two-factor") {
      if (!(await code())) return "Nothing was changed.";
      r = await post(url, method, body);
    }
    if (!r.ok) return r.j.error ?? "Something went wrong. Try again.";
    router.refresh();
    return null;
  }, [code, router]);
  const save = useCallback<Kit["save"]>(async url => {
    let r = await fetch(url);
    if (r.status === 401 && ((await r.clone().json().catch(() => ({}))) as Answer).code === "two-factor") {
      if (!(await code())) return "Nothing was downloaded.";
      r = await fetch(url);
    }
    if (!r.ok) return ((await r.json().catch(() => ({}))) as Answer).error ?? "Could not download it.";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await r.blob());
    a.download = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? "epixo";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return null;
  }, [code]);
  return (
    <Ctx.Provider value={{ send, save }}>
      {children}
      {ask && <Sheet title="Confirm it is you" onClose={() => ask(false)}><CodeForm onDone={() => ask(true)} /></Sheet>}
    </Ctx.Provider>
  );
}

export function CodeForm({ onDone, step = "check", label = "Continue", recovery = true }: { onDone: (j: Answer) => void; step?: "check" | "confirm"; label?: string; recovery?: boolean }) {
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [lost, setLost] = useState(false);
  const go = async (value: string) => {
    if (busy) return;
    setBusy(true);
    setErr("");
    const r = await post("/api/admin/two-factor", "POST", { step, code: value });
    setBusy(false);
    if (r.ok) onDone(r.j);
    else { setErr(r.j.error ?? "Try again."); setCode(""); }
  };
  return (
    <form className="mx-auto max-w-[340px] text-center" onSubmit={e => { e.preventDefault(); go(code); }}>
      <label className="block text-[15px] text-graphite" htmlFor="code">{lost ? "Enter one of your recovery codes." : "Enter the code from your authenticator app."}</label>
      <input
        id="code" key={String(lost)} className={`field mt-4 h-14! text-center font-semibold tabular-nums ${lost ? "text-[19px]" : "pl-[0.35em]! text-[26px]! tracking-[0.35em]"}`} value={code} autoFocus autoComplete="one-time-code" spellCheck={false}
        inputMode={lost ? "text" : "numeric"} maxLength={lost ? 20 : 7} placeholder={lost ? "xxxx-xxxx-xxxx" : "000000"} aria-invalid={!!err}
        onChange={e => { const v = lost ? e.target.value : e.target.value.replace(/\D/g, "").slice(0, 6); setCode(v); setErr(""); if (!lost && v.length === 6) go(v); }}
      />
      {err && <p className="mt-3 text-[14px] text-danger" role="alert">{err}</p>}
      <button className="btn btn-primary mt-5 w-full" disabled={busy || code.length < 6}>{busy ? "Checking" : label}</button>
      {recovery && <button type="button" className="btn btn-link mt-5 text-[15px]" onClick={() => { setLost(!lost); setCode(""); setErr(""); }}>{lost ? "Use the app instead" : "Use a recovery code"}</button>}
    </form>
  );
}

export function Sheet({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, el = box.current!;
    const key = (e: KeyboardEvent) => {
      if ([...document.querySelectorAll("[data-sheet]")].pop() !== el) return;
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const all = [...el.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input, select, textarea")], first = all[0], last = all.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    if (!el.contains(document.activeElement)) el.focus();
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = "";
      before?.focus?.();
    };
  }, []);
  return (
    <div className="scrim-in fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div ref={box} data-sheet tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`sheet-in max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-paper shadow-[var(--shadow-float)] outline-none sm:rounded-[28px] ${wide ? "max-w-[680px]" : "max-w-[500px]"}`}>
        <div className="glass sticky top-0 z-10 flex items-center justify-between gap-4 py-4 pl-6 pr-4">
          <h2 className="truncate font-sans text-[18px] font-semibold tracking-normal">{title}</h2>
          <button className="grid size-9 shrink-0 place-items-center rounded-full bg-fill text-graphite hover:bg-fill-strong" onClick={onClose} aria-label="Close"><X size={16} strokeWidth={2.4} /></button>
        </div>
        <div className="px-6 pb-7 pt-2">{children}</div>
      </div>
    </div>
  );
}

export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="ios-switch disabled:opacity-50" onClick={() => onChange(!on)} />;
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[14px] font-medium text-graphite">{label}</span>{children}</label>;
}

// Runs one change at a time and keeps what went wrong.
export function useAct() {
  const { send, save } = useKit();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const run = async (job: Promise<string | null>, done?: () => void) => {
    setBusy(true);
    setErr("");
    const e = await job;
    setBusy(false);
    if (e) setErr(e);
    else done?.();
    return !e;
  };
  return { busy, err, act: (url: string, method: string, body?: unknown, done?: () => void) => run(send(url, method, body), done), download: (url: string) => run(save(url)) };
}

export const Oops = ({ children }: { children: string }) => (children ? <p className="mt-4 text-[14px] text-danger" role="alert">{children}</p> : null);

// A button that asks once more before something that cannot be undone.
export function Sure({ label, sure, onYes, disabled }: { label: string; sure: string; onYes: () => void; disabled?: boolean }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return; const t = setTimeout(() => setAsk(false), 6000); return () => clearTimeout(t); }, [ask]);
  return <button type="button" disabled={disabled} className={`btn btn-sm ${ask ? "bg-danger text-white" : "btn-quiet text-danger!"}`} onClick={() => (ask ? (setAsk(false), onYes()) : setAsk(true))}>{ask ? sure : label}</button>;
}
