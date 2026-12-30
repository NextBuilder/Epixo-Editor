import { batch, fail, guard, json, newId } from "@/lib/server";
import { inUse, putMedia, removeMedia, toRemove } from "@/lib/media";
import { MAX_SIDE, readPicture } from "@/lib/pictures";

// The photo someone uploaded, if they have one. A photo from the account they sign in with is not kept here.
const photoOf = (u: { avatar: string | null }) => (u.avatar?.startsWith("/api/media/avatars/") ? [u.avatar.slice("/api/media/".length)] : []);

export async function POST(req: Request) {
  const g = await guard(req, { auth: true, rate: ["avatar", 10, 600] });
  if (g.error) return g.error;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("Choose an image.");
  if (file.size > 2_000_000) return fail("Profile photos must be under 2 MB.");
  const buf = await file.arrayBuffer();
  const kind = readPicture(buf)?.type;
  if (!kind) return fail(`Use a PNG, JPEG or WebP picture of up to ${MAX_SIDE} × ${MAX_SIDE} pixels.`);
  const key = `avatars/${g.user!.id.toLowerCase()}/${newId(10)}.${kind}`;
  await batch([toRemove([key])]);
  await putMedia(key, buf, kind === "jpg" ? "image/jpeg" : `image/${kind}`);
  const url = `/api/media/${key}`, old = photoOf(g.user!);
  await batch([["UPDATE users SET avatar = ? WHERE id = ?", url, g.user!.id], inUse([key]), toRemove(old)]);
  await removeMedia(old);
  return json({ ok: true, avatar: url });
}

export async function DELETE(req: Request) {
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  const old = photoOf(g.user!);
  await batch([["UPDATE users SET avatar = NULL WHERE id = ?", g.user!.id], toRemove(old)]);
  await removeMedia(old);
  return json({ ok: true });
}
