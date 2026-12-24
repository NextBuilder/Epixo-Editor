// Official logos from Simple Icons (CC0), white on a circle of the brand's own colour.
import { siBehance, siBluesky, siBuymeacoffee, siDiscord, siDribbble, siFacebook, siGithub, siGitlab, siHackaday, siHackster, siInstagram, siInstructables, siKofi, siLinktree, siMastodon, siMedium, siPatreon, siPinterest, siPrintables, siReddit, siSubstack, siTelegram, siThingiverse, siThreads, siTiktok, siTwitch, siWhatsapp, siX, siYoutube } from "simple-icons";
import type { SocialKey } from "@/lib/profile";

type Mark = { path: string; hex: string };
const LINKEDIN = "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z";
const GLOBE = "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.7 15.7 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14a8.2 8.2 0 0 1 0-4h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 0 1 5.07 16zm2.95-8H5.07a7.99 7.99 0 0 1 4.33-3.56A15.7 15.7 0 0 0 8.02 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38a8.2 8.2 0 0 1 0 4h-3.38z";

const MARKS: Record<SocialKey, Mark> = {
  website: { path: GLOBE, hex: "0071E3" }, linkedin: { path: LINKEDIN, hex: "0A66C2" },
  x: siX, instagram: siInstagram, facebook: siFacebook, threads: siThreads, bluesky: siBluesky, mastodon: siMastodon, reddit: siReddit,
  youtube: siYoutube, tiktok: siTiktok, twitch: siTwitch, discord: siDiscord, telegram: siTelegram, whatsapp: siWhatsapp,
  github: siGithub, gitlab: siGitlab, hackster: siHackster, instructables: siInstructables, hackaday: siHackaday, printables: siPrintables, thingiverse: siThingiverse,
  medium: siMedium, substack: siSubstack, behance: siBehance, dribbble: siDribbble, pinterest: siPinterest,
  patreon: siPatreon, kofi: siKofi, buymeacoffee: siBuymeacoffee, linktree: siLinktree,
};

const PALE = /^(FABF15|FFDD00)$/i;
// These logos are already a full circle with the sign cut out of it.
const ROUND: SocialKey[] = ["hackster", "facebook", "telegram"];

export function BrandMark({ k, size = 36 }: { k: SocialKey; size?: number }) {
  const m = MARKS[k], round = ROUND.includes(k), glyph = round ? size : Math.round(size * 0.27) * 2;
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-full" style={{ width: size, height: size, background: round ? "#fff" : `#${m.hex}`, boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.16)" }} aria-hidden>
      <svg viewBox="0 0 24 24" width={glyph} height={glyph} fill={round ? `#${m.hex}` : PALE.test(m.hex) ? "#1D1D1F" : "#fff"}><path d={m.path} /></svg>
    </span>
  );
}
