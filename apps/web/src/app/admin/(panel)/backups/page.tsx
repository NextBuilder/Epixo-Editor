import { BackupList, type BackupRow } from "@/components/admin/backups";
import { adminPage } from "@/lib/admin";
import { KEEP_DAYS } from "@/lib/backup";
import { all, env } from "@/lib/server";
import { masterKey } from "@/lib/two-factor";

export default async function Backups() {
  await adminPage();
  return <BackupList list={await all<BackupRow>("SELECT id, at, bytes, rows, made_by, pictures FROM backups ORDER BY at DESC LIMIT 100")} days={KEEP_DAYS} ready={!!masterKey(await env())} />;
}
