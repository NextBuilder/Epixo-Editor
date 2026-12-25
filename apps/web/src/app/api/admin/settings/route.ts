import { SettingsPatch } from "@/lib/settings";
import { adminGuard, audited, fail, json, now, settings } from "@/lib/server";

export async function PATCH(req: Request) {
  const g = await adminGuard(req, "owner", { fresh: true });
  if (g.error) return g.error;
  const p = SettingsPatch.safeParse(await req.json().catch(() => null)), changes = p.success ? Object.entries(p.data).filter(([, v]) => v !== undefined) : [];
  if (!changes.length) return fail("That setting is not valid.");
  const was = (await settings(true)) as Record<string, unknown>;
  await audited(g.user, "Changed settings", changes.map(c => c[0]).join(", "), changes.map(([k, v]) => `${k}: ${was[k] ?? "default"} to ${v ?? "default"}`).join(", "),
    changes.map(([k, v]) => ["INSERT INTO settings (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3", k, JSON.stringify(v), now()]));
  return json({ ok: true, settings: await settings(true) });
}
