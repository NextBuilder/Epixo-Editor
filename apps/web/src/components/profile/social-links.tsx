import { BrandMark } from "@/components/brand";
import { PLATFORMS, type SocialKey } from "@/lib/profile";

export function SocialLinks({ socials, rel = "me noopener nofollow ugc", size = 36 }: { socials: Partial<Record<SocialKey, string>>; rel?: string; size?: number }) {
  const list = PLATFORMS.filter(p => socials[p.key]);
  if (!list.length) return null;
  return (
    <ul className="flex flex-wrap items-center justify-center gap-3.5">
      {list.map(p => (
        <li key={p.key}>
          <a href={socials[p.key]} target="_blank" rel={rel} title={p.label} aria-label={p.label} className="press block rounded-full transition-opacity duration-200 hover:opacity-80">
            <BrandMark k={p.key} size={size} />
          </a>
        </li>
      ))}
    </ul>
  );
}
