import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { configured, safeNext, type Provider } from "@/lib/auth";
import { isProduction, signInOpen } from "@/lib/access";
import { env, settings } from "@/lib/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const ERR: Record<string, string> = {
  "not-configured": "That way to sign in is not set up on this site yet.",
  cancelled: "Sign-in was cancelled. Try again when you are ready.",
  failed: "Sign-in did not finish. Try again.",
  suspended: "This account is suspended. If you think this is a mistake, contact us.",
  closed: "New accounts are not open yet. You can still design, export and open any project.",
};

const icon = "size-[18px]";
const BUTTONS: Record<Provider, { label: string; look: string; mark: React.ReactNode }> = {
  apple: {
    label: "Continue with Apple",
    look: "btn-ink",
    mark: <svg className={icon} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" /></svg>,
  },
  google: {
    label: "Continue with Google",
    look: "btn-quiet",
    mark: <svg className={icon} viewBox="0 0 24 24" aria-hidden><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8z" /><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" /><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z" /><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" /></svg>,
  },
  github: {
    label: "Continue with GitHub",
    look: "btn-quiet",
    mark: <svg className={icon} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.3 4.6 18.3 5 18.3 5c.7 1.6.2 2.8.1 3.2.8.8 1.3 1.9 1.3 3.1 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5z" /></svg>,
  },
};
const ORDER: Provider[] = ["apple", "google", "github"];

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = encodeURIComponent(safeNext(sp.next ?? null));
  const e = await env();
  const { sign_in } = await settings(), on = configured(e, sign_in), ready = ORDER.filter(p => on.includes(p)), open = signInOpen(e, sign_in);
  return (
    <div className="mx-auto flex max-w-[400px] flex-col items-center px-5 pt-16 text-center sm:pt-24">
      <span className="scale-in rounded-[22px] shadow-[0_14px_34px_-12px_rgb(0_113_227/0.55)]"><Logo size={64} markOnly /></span>
      <h1 className="t-title mt-7">Sign in to Epixo</h1>
      <p className="mt-2 text-[17px] text-graphite">{open ? "Save, publish and work with your team." : "Accounts are private for now. The editor is open to everyone."}</p>
      {sp.error && <p className="mt-6 w-full rounded-2xl bg-amber-soft px-4 py-3 text-[15px] text-amber">{ERR[sp.error] ?? ERR.failed}</p>}
      <div className="mt-8 flex w-full flex-col gap-3">
        {ready.map(p => (
          <a key={p} href={`/api/auth/${p}?next=${next}`} className={`btn btn-lg w-full ${BUTTONS[p].look}`}>{BUTTONS[p].mark}{BUTTONS[p].label}</a>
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
