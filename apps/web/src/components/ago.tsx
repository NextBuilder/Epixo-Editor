import { ago, timeAgo } from "@/lib/format";

// "5m ago". Time passes between making a page and showing it, so the browser may work out a different answer than the server.
export function Ago({ at, small }: { at: number; small?: boolean }) {
  return <time dateTime={new Date(at * 1000).toISOString()} suppressHydrationWarning>{small ? ago(at) : timeAgo(at)}</time>;
}
