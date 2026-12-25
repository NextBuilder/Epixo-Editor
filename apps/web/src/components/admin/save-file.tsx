"use client";

import { Download } from "@/components/icons";
import { Oops, useAct } from "./kit";

export function SaveFile({ url, label }: { url: string; label: string }) {
  const { busy, err, download } = useAct();
  return <span className="text-right"><button className="btn btn-quiet btn-sm" disabled={busy} onClick={() => download(url)}><Download size={15} />{busy ? "Preparing" : label}</button><Oops>{err}</Oops></span>;
}
