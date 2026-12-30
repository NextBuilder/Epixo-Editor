// A key starting with a slash is a picture that ships with the site, in public/designs.
export const pictureUrl = (key: string) => (key.startsWith("/") ? key : `/api/media/${key}`);

type Pictures = { images: string };
const keys = (p: Pictures) => { try { return JSON.parse(p.images) as string[]; } catch { return []; } };
// The last file of a project can be a small copy of its first screen, for lists. It is not a screen of its own.
export const isSmall = (key: string) => /\/small-[a-z0-9]+\.(png|webp)$/.test(key);

export const imagesOf = (p: Pictures): string[] => keys(p).filter(k => !isSmall(k)).map(pictureUrl);

// The same picture in every size there is, as the longest side and the address. Browsers take the smallest that looks sharp.
export type Still = { src: string; sizes: [number, string][] };
export function stillOf(src: string, small?: string): Still {
  const shipped = /^\/designs\/((?:motion|screens)\/[\w-]+)\.png$/.exec(src)?.[1];
  if (shipped) return { src, sizes: [[640, `/designs/640/${shipped}.webp`], [960, `/designs/960/${shipped}.webp`], [1440, src]] };
  return { src, sizes: small ? [[640, small], [1280, src]] : [] };
}
export function firstStill(p: Pictures): Still | null {
  const first = imagesOf(p)[0], small = keys(p).find(isSmall);
  return first ? stillOf(first, small && pictureUrl(small)) : null;
}
// The smallest one, for thumbnails.
export const thumbOf = (p: Pictures) => { const s = firstStill(p); return s && (s.sizes[0]?.[1] ?? s.src); };
// Sizes are of the longest side, and browsers want widths.
export const srcSetOf = (s: Still, w: number, h: number) => s.sizes.map(([side, url]) => `${url} ${Math.round(side * Math.min(1, w / h))}w`).join(", ") || undefined;
