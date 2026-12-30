export function timeAgo(t: number) {
  const s = Math.max(1, Math.floor(Date.now() / 1000) - t);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 2) return "Yesterday";
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(t * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: s > 86400 * 300 ? "numeric" : undefined });
}

// The same, for the middle of a sentence.
export const ago = (t: number) => timeAgo(t).replace(/^(Just|Yesterday)/, w => w.toLowerCase());

export const SOCIAL = {
  youtube: "https://youtube.com/@NextBuilderIO",
  instagram: "https://instagram.com/next_builder",
  github: "https://github.com/NextBuilder",
  linkedin: "https://www.linkedin.com/company/nextbuilderio/",
  x: "https://x.com/NEXTBUILDERIO",
  instructables: "https://www.instructables.com/member/Next%20Builder%20DIY/",
  hackster: "https://hackster.io/NEXTBUILDER",
};

export const newProjectId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), x => "abcdefghijkmnpqrstuvwxyz23456789"[x % 32]).join("");

// 940, 1.2K, 3.4M.
export const shortCount = (n: number) => new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export function browserName(agent: string) {
  const app = /Edg\//.test(agent) ? "Edge" : /OPR\//.test(agent) ? "Opera" : /Firefox\//.test(agent) ? "Firefox" : /Chrome\//.test(agent) ? "Chrome" : /Safari\//.test(agent) ? "Safari" : "Browser";
  const on = /iPhone/.test(agent) ? "iPhone" : /iPad/.test(agent) ? "iPad" : /Android/.test(agent) ? "Android" : /Mac OS/.test(agent) ? "Mac" : /Windows/.test(agent) ? "Windows" : /Linux/.test(agent) ? "Linux" : "";
  return on ? `${app} on ${on}` : app;
}

// The browser and country of a new sign-in, in words.
export function signInNote(h: Headers) {
  const code = h.get("cf-ipcountry") ?? "";
  let country = "";
  try { if (/^[A-Z]{2}$/.test(code) && code !== "XX") country = new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? ""; } catch {}
  return `${browserName(h.get("user-agent") ?? "")}, ${country || "country not known"}`;
}
