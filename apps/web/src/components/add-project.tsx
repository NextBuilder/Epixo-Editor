"use client";

import { useState } from "react";
import { Plus } from "@/components/icons";
import { call } from "./team-list";

// Shares one of the maker's own projects with this team.
export function AddProject({ team, mine }: { team: string; mine: { id: string; name: string }[] }) {
  const [err, setErr] = useState("");
  return (
    <div className="text-right">
      <span className="btn btn-primary relative focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-signal">
      <Plus size={16} strokeWidth={2.4} />Share a project
      <select className="absolute inset-0 w-full cursor-pointer opacity-0" value="" aria-label="Share a project" onChange={async e => {
        const r = await call(`/api/projects/${e.target.value}`, "PATCH", { team });
        if (r.ok) location.reload();
        else setErr(r.error);
      }}>
        <option value="" disabled>Share a project</option>
        {mine.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      </span>
      {err && <p className="mt-2 text-[14px] text-danger" role="alert">{err}</p>}
    </div>
  );
}
