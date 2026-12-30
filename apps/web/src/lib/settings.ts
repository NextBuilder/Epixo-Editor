import { z } from "zod";

// What the owner can change for the whole site, with the value used until they do. Checked again every time it is read.
const on = (fallback: boolean) => z.boolean().catch(fallback);
export const SETTINGS = {
  // "admins" is what "owner" was called at first.
  sign_in: z.preprocess(v => (v === "admins" ? "owner" : v), z.enum(["", "owner", "open"])).catch(""),
  approve: on(false),
  read_only: on(false),
  publishing: on(true),
  comments: on(true),
  hiring: on(true),
  teams: on(true),
  connections: on(true),
};
// What the dashboard may send. Unlike reading, anything wrong is refused.
export const SettingsPatch = z.object({
  sign_in: z.enum(["owner", "open"]), approve: z.boolean(), read_only: z.boolean(), publishing: z.boolean(), comments: z.boolean(), hiring: z.boolean(), teams: z.boolean(), connections: z.boolean(),
}).partial().strict();
export type Settings = { [K in keyof typeof SETTINGS]: z.infer<(typeof SETTINGS)[K]> };
export type Feature = "publishing" | "comments" | "hiring" | "teams" | "connections";

export function readSettings(rows: { key: string; value: string }[]): Settings {
  const given: Record<string, unknown> = {};
  for (const r of rows) try { given[r.key] = JSON.parse(r.value); } catch {}
  return Object.fromEntries(Object.entries(SETTINGS).map(([k, s]) => [k, s.parse(given[k])])) as Settings;
}

// In force while the settings have never been read: nobody new gets in.
export const UNKNOWN: Settings = { ...readSettings([]), sign_in: "owner" };

export const PAUSED: Record<Feature, string> = {
  publishing: "Publishing is paused right now. Your project is safe in your account.",
  comments: "Comments are paused right now.",
  hiring: "Hire requests are paused right now.",
  teams: "Changes to teams are paused right now.",
  connections: "AI connections are paused right now.",
};
