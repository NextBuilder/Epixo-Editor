"use client";

import { useRef, useState } from "react";
import { Import } from "@/components/icons";
import { openedProject } from "@/lib/lvgl";
import { newProjectId } from "@/lib/format";
import { call } from "./team-list";

type Proj = { pid?: string; name?: string };

// Every project in a file: a saved project, or all of them in the file from Settings, Download your data.
async function projectsIn(file: File): Promise<Proj[]> {
  if (file.size > 60_000_000) return [];
  const data = await file.text().then(JSON.parse).catch(() => null);
  const found = Array.isArray(data?.projects) ? data.projects.map((p: { json?: unknown } | null) => p?.json) : [data];
  const clean = await Promise.all(found.map((p: unknown) => openedProject(p)));
  return clean.filter(Boolean) as Proj[];
}

export function ImportButton() {
  const pick = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const read = async (files: File[]) => {
    setErr("");
    setNote("Reading");
    const all: Proj[] = [], bad: string[] = [];
    for (const f of files) {
      const got = await projectsIn(f).catch(() => []);
      if (got.length) all.push(...got);
      else bad.push(f.name);
    }
    let saved = 0, stop = "";
    for (const p of all) {
      setNote(all.length > 1 ? `Importing ${saved + 1} of ${all.length}` : "Importing");
      p.pid = newProjectId();
      const r = await call(`/api/projects/${p.pid}`, "PUT", p);
      if (!r.ok) { stop = r.error; break; }
      saved++;
    }
    if (saved && !stop && !bad.length) return location.assign("/dashboard");
    setNote("");
    const left = saved ? `Imported ${saved} of ${all.length + bad.length}. ` : "";
    setErr(left + (stop || (bad.length === 1 ? `${bad[0]} is not an Epixo project. Choose a file that ends in .epixo.json.` : `${bad.length} files are not Epixo projects. Choose files that end in .epixo.json.`)));
  };
  return (
    <div className="flex flex-col items-end">
      <button className="btn btn-quiet" disabled={!!note} onClick={() => pick.current!.click()}><Import size={16} strokeWidth={2.4} />{note || "Import"}</button>
      <input ref={pick} type="file" accept=".json,application/json" multiple hidden aria-label="Epixo project files" onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) read(f); }} />
      <span className="sr-only" role="status">{note}</span>
      {err && <p className="mt-2 max-w-xs text-right text-[14px] text-danger" role="alert">{err}</p>}
    </div>
  );
}
