"use client";

import { useState } from "react";

export function SignOutOthers() {
  const [state, setState] = useState<"" | "busy" | "done" | "failed">("");
  if (state === "done") return <p className="text-[14px] text-live" role="status">Every other browser is signed out</p>;
  return (
    <button className="btn btn-quiet btn-sm" disabled={state === "busy"} onClick={async () => {
      setState("busy");
      setState((await fetch("/api/auth/logout?others=1", { method: "POST" }).catch(() => null))?.ok ? "done" : "failed");
    }}>{state === "failed" ? "Try again" : "Sign out every other browser"}</button>
  );
}
