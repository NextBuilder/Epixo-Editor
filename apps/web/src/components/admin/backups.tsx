"use client";

import { Empty } from "@/components/empty";
import { Database } from "@/components/icons";
import { Ago } from "../ago";
import { Oops, Sure, useAct } from "./kit";
import { SaveFile } from "./save-file";

export type BackupRow = { id: string; at: number; bytes: number; rows: number; made_by: string; pictures: number };
const size = (b: number) => (b < 1e6 ? `${Math.max(1, Math.round(b / 1000))} KB` : `${(b / 1e6).toFixed(1)} MB`);

export function BackupList({ list, days, ready }: { list: BackupRow[]; days: number; ready: boolean }) {
  const { busy, err, act } = useAct();
  return (
    <>
      <div className="flex items-center justify-between gap-4"><h1 className="t-title">Backups</h1><button className="btn btn-primary btn-sm" disabled={busy || !ready} onClick={() => act("/api/admin/backups", "POST")}>{busy ? "Working" : "Back up now"}</button></div>
      <p className="mt-2 max-w-[60ch] text-[15px] text-graphite">Made every day, encrypted and kept for {days} days. They hold accounts, projects and community posts, but not sign-ins or keys. Download one every month and keep it outside Cloudflare.</p>
      <p className="mt-2 max-w-[60ch] text-[15px] text-graphite">{list[0]?.pictures ? `${list[0].pictures.toLocaleString("en")} ${list[0].pictures === 1 ? "file is" : "files are"} named in the newest one but not inside it: profile photos, pictures of published projects, and earlier versions. The end of the backup lists each of them. Every project itself is inside.` : "Profile photos, pictures of published projects and earlier versions are kept as files. A backup names them but does not hold them. There are none in the newest one."}</p>
      {!ready && <p className="mt-4 rounded-2xl bg-amber-soft px-4 py-3 text-[15px] text-amber">Backups need a key on the server. Set DATA_KEY, at least 32 characters long, to turn them on.</p>}
      <Oops>{err}</Oops>
      {list.length ? (
        <ul className="inset-group mt-6">
          {list.map(b => (
            <li key={b.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 px-4 py-3">
              <Database size={22} className="shrink-0 text-graphite" />
              <span className="min-w-[160px] flex-1"><span className="block text-[15px]">{new Date(b.at * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</span><span className="block text-[13px] text-mist"><Ago at={b.at} />, {b.rows.toLocaleString("en")} records, {size(b.bytes)}{b.made_by ? `, by @${b.made_by}` : ""}</span></span>
              <SaveFile url={`/api/admin/backups/${b.id}`} label="Download" />
              <Sure label="Delete" sure="Delete now" disabled={busy} onYes={() => act(`/api/admin/backups/${b.id}`, "DELETE")} />
            </li>
          ))}
        </ul>
      ) : <div className="mt-6"><Empty title="No backups yet" body="The first one is made within the hour. You can also make one now." /></div>}
    </>
  );
}
