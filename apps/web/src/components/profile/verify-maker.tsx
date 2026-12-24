"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function VerifyMaker({ handle, verified }: { handle: string; verified: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const router = useRouter();
  return (
    <>
      <button
        className="btn btn-quiet btn-sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const r = await fetch(`/api/users/${handle}/verify`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ verified: !verified }) }).catch(() => null);
          setBusy(false);
          setErr(r?.ok ? "" : "Could not save that. Try again.");
          if (r?.ok) router.refresh();
        }}
      >
        {verified ? "Remove verification" : "Verify maker"}
      </button>
      {err && <p role="alert" className="w-full text-[14px] text-danger">{err}</p>}
    </>
  );
}
