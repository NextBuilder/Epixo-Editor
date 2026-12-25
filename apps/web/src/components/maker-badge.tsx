import { BADGE_COLORS, type BadgeIcon, type BadgeLook } from "@/lib/badges";
import { Bolt, Bug, Cap, Code, Crown, Handshake, Heart, Medal, MessageCircle, Palette, Rocket, Star, Trophy, Wrench } from "./icons";

export const ICONS: Record<BadgeIcon, typeof Star> = { star: Star, medal: Medal, trophy: Trophy, crown: Crown, rocket: Rocket, bolt: Bolt, heart: Heart, code: Code, wrench: Wrench, palette: Palette, cap: Cap, bug: Bug, handshake: Handshake, chat: MessageCircle };

export function MakerBadge({ badge }: { badge: Omit<BadgeLook, "id"> }) {
  const Icon = ICONS[badge.icon] ?? Star, color = BADGE_COLORS[badge.color] ?? BADGE_COLORS.graphite;
  return (
    <span title={badge.note || undefined} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-card pl-1 pr-3 text-[13px] font-medium shadow-[var(--shadow-card)]">
      <span className="grid size-5 place-items-center rounded-full text-white" style={{ background: color }}><Icon size={12} weight="fill" /></span>
      {badge.name}
    </span>
  );
}
