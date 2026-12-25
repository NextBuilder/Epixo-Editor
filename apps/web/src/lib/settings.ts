import { z } from "zod";

// What the owner can change for the whole site, with the value used until they do. Checked again every time it is read.
const on = (fallback: boolean) => z.boolean().catch(fallback);
export const SETTINGS = {
  sign_in: z.enum(["", "admins", "open"]).catch(""),
  approve: on(false),
  read_only: on(false),
  publishing: on(true),
  comments: on(true),
  hiring: on(true),
  teams: on(true),
  ai: on(true),
  connections: on(true),
  ai_daily: z.number().int().min(0).max(100_000).nullable().catch(null),
  ai_free: z.number().int().min(0).max(1000).nullable().catch(null),
};
// What the dashboard may send. Unlike reading, anything wrong is refused.
export const SettingsPatch = z.object({
  sign_in: z.enum(["admins", "open"]), approve: z.boolean(), read_only: z.boolean(), publishing: z.boolean(), comments: z.boolean(), hiring: z.boolean(), teams: z.boolean(), ai: z.boolean(), connections: z.boolean(),
  ai_daily: z.number().int().min(0).max(100_000).nullable(), ai_free: z.number().int().min(0).max(1000).nullable(),
}).partial().strict();
export type Settings = { [K in keyof typeof SETTINGS]: z.infer<(typeof SETTINGS)[K]> };
export type Feature = "publishing" | "comments" | "hiring" | "teams" | "ai" | "connections";

export function readSettings(rows: { key: string; value: string }[]): Settings {
  const given: Record<string, unknown> = {};
  for (const r of rows) try { given[r.key] = JSON.parse(r.value); } catch {}
  return Object.fromEntries(Object.entries(SETTINGS).map(([k, s]) => [k, s.parse(given[k])])) as Settings;
}

export const PAUSED: Record<Feature, string> = {
  publishing: "Publishing is paused right now. Your project is safe in your account.",
  comments: "Comments are paused right now.",
  hiring: "Hire requests are paused right now.",
  teams: "Changes to teams are paused right now.",
  ai: "AI design is paused right now.",
  connections: "AI connections are paused right now.",
};
