import { SealCheck, CheckCircle } from "@/data/icons";

const KIND = {
  ready: { shape: SealCheck[2], color: "#0095F6", label: "Ready to use", note: "Ready to use, checked against the brand's own page or an official driver" },
  board: { shape: SealCheck[2], color: "#2BA84A", label: "Verified", note: "Pins checked against the brand's code or an official driver" },
  admin: { shape: CheckCircle[2], color: "#0095F6", label: "Epixo admin", note: "Epixo admin" },
  verified: { shape: CheckCircle[2], color: "#2BA84A", label: "Verified maker", note: "Verified maker" },
} as const;

// One tick each: blue when it is ready to use, green on a board whose display driver is yours to add.
export const boardTick = (b: { ready?: boolean; verified?: boolean }) => (b.ready ? "ready" : b.verified ? "board" : null) as "ready" | "board" | null;

export type Badge = "admin" | "verified" | null;

// Centred on the capital letters of the name before it, at any text size.
export function Tick({ kind, size = 16 }: { kind: keyof typeof KIND | null | undefined; size?: number }) {
  if (!kind) return null;
  const k = KIND[kind];
  return (
    <span className="shrink-0 whitespace-nowrap">
      <svg width={size} height={size} viewBox="0 0 256 256" role="img" aria-label={k.label} className="inline-block" style={{ marginLeft: "max(4px, 0.22em)", verticalAlign: `calc(0.5cap - ${size / 2}px)` }}>
        <title>{k.note}</title>
        <rect x="72" y="76" width="112" height="104" fill="#fff" />
        <path fill={k.color} d={k.shape} />
      </svg>
    </span>
  );
}

// A long name is cut short before its tick, never the tick itself.
export function Named({ children, kind, size }: { children: React.ReactNode; kind: keyof typeof KIND | null | undefined; size?: number }) {
  return (
    <span className="inline-flex max-w-full items-baseline align-bottom">
      <span className="truncate">{children}</span>
      <Tick kind={kind} size={size} />
    </span>
  );
}
