import { AsyncLocalStorage } from "node:async_hooks";

// Takes the place of "next/headers" in worker.ts (see "alias" in wrangler.jsonc). Reads only: answers from there set no cookies.
const asked = new AsyncLocalStorage<Request>();
export const withRequest = <T>(req: Request, run: () => T) => asked.run(req, run);
export const headers = async () => asked.getStore()!.headers;
export async function cookies() {
  const list = new Map<string, string>();
  for (const part of (asked.getStore()!.headers.get("cookie") ?? "").split(";")) {
    const i = part.indexOf("="), name = part.slice(0, i).trim();
    if (i > 0 && !list.has(name)) list.set(name, part.slice(i + 1).trim());
  }
  const no = () => { throw new Error("Cookies can only be set by the Next.js server"); };
  return { get: (name: string) => (list.has(name) ? { name, value: list.get(name)! } : undefined), set: no, delete: no };
}
