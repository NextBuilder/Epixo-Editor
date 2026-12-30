import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { PROVIDER_MARK } from "@/components/provider-mark";
import { isProduction, offered, signInOpen, type Provider } from "@/lib/access";
import { LABEL, safeNext } from "@/lib/auth";
import { env, settings } from "@/lib/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERR: Record<string, string> = {
  "not-configured": "That way to sign in is not set up on this site yet.",
  cancelled: "Sign-in was cancelled. Try again when you are ready.",
  failed: "Sign-in did not finish. Try again.",
  suspended: "This account is suspended. If you think this is a mistake, contact us.",
  link: "Sign in with GitHub first, then link this account in Settings.",
  closed: "New accounts are not open yet. You can still design, export and open any project.",
};

const LOOK: Record<Provider, string> = { apple: "btn-ink", google: "btn-quiet", github: "btn-quiet" };
const ORDER: Provider[] = ["apple", "google", "github"];

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = encodeURIComponent(safeNext(sp.next ?? null));
  const e = await env();
  const { sign_in } = await settings(), on = offered(e, sign_in), ready = ORDER.filter(p => on.includes(p)), open = signInOpen(e, sign_in);
  return (
    <div className="mx-auto flex max-w-[400px] flex-col items-center px-5 pt-16 text-center sm:pt-24">
      <span className="scale-in rounded-[22px] shadow-[0_14px_34px_-12px_rgb(0_113_227/0.55)]"><Logo size={64} markOnly /></span>
      <h1 className="t-title mt-7">Sign in to Epixo</h1>
      <p className="mt-2 text-[17px] text-graphite">{open ? "Save, publish and work with your team." : "Accounts are private for now. The editor is open to everyone."}</p>
      {sp.error && <p className="mt-6 w-full rounded-2xl bg-amber-soft px-4 py-3 text-[15px] text-amber">{ERR[sp.error] ?? ERR.failed}</p>}
      <div className="mt-8 flex w-full flex-col gap-3">
        {ready.map(p => (
          <a key={p} href={`/api/auth/${p}?next=${next}`} className={`btn btn-lg w-full ${LOOK[p]}`}>{PROVIDER_MARK[p]}Continue with {LABEL[p]}</a>
        ))}
        {!ready.length && <p className="rounded-2xl bg-fill px-4 py-3 text-[15px] text-graphite">Sign-in opens soon. You can design and export without an account.</p>}
        {!open && <a href="/editor" className="btn btn-link mt-2">Open the editor</a>}
        {e.DEV_LOGIN === "1" && !isProduction(e) && (
          <a href={`/api/auth/dev?next=${next}`} className="btn btn-link mt-1">
            Local test sign-in
          </a>
        )}
      </div>
      <p className="mt-8 text-[13px] text-mist">
        We only ask for your name and picture, never your email or password. By continuing you agree to the <a href="/terms" className="text-signal hover:underline">terms</a> and <a href="/privacy" className="text-signal hover:underline">privacy policy</a>.
      </p>
    </div>
  );
}
