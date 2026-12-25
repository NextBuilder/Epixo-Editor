import { z } from "zod";

// Badges are drawn from this fixed set, so nothing typed into one can become code or an outside address.
export const BADGE_ICONS = ["star", "medal", "trophy", "crown", "rocket", "bolt", "heart", "code", "wrench", "palette", "cap", "bug", "handshake", "chat"] as const;
export const BADGE_COLORS = { blue: "#0071E3", green: "#248A3D", amber: "#B25000", rose: "#D6275A", violet: "#8944AB", graphite: "#636368" } as const;
export type BadgeIcon = (typeof BADGE_ICONS)[number];
export type BadgeColor = keyof typeof BADGE_COLORS;
export type BadgeLook = { id: string; name: string; icon: BadgeIcon; color: BadgeColor; note: string };

export const BadgeBody = z.object({
  name: z.string().transform(s => s.replace(/\s+/g, " ").trim()).pipe(z.string().min(2).max(30)),
  icon: z.enum(BADGE_ICONS),
  color: z.enum(Object.keys(BADGE_COLORS) as [BadgeColor, ...BadgeColor[]]),
  note: z.string().trim().max(120).default(""),
}).strict();
