import core from "@/data/epixo-core.cjs";
import { batch, fail, first, guard, json, newId, now, settings } from "@/lib/server";
import { cleanTags, readProject } from "@/lib/project";
import { inUse, putMedia, removeMedia, toRemove } from "@/lib/media";
import { readPicture } from "@/lib/pictures";
import { STORAGE, fullFor, usedBy, withinStorage } from "@/lib/storage";
import { notify } from "@/lib/notify";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const g = await guard(req, { auth: true, feature: "publishing", rate: ["publish", 10, 600], daily: 60 });
  if (g.error) return g.error;
  const user = g.user!;
  const project = await first<{ json: string; owner_id: string }>("SELECT json, owner_id FROM projects WHERE id = ?", id);
  if (!project) return fail("Save the project to your account first.", 404);
  if (project.owner_id !== user.id) return fail("Only the person who made this project can publish it.", 403);
  // Other people open what is published, so only a cleaned copy goes out.
  const safe = readProject(project.json) && core.cleanProject(JSON.parse(project.json));
  const shared = safe ? JSON.stringify(safe) : "";
  const meta = readProject(shared);
  if (!meta) return fail("This project could not be read.");
  const form = await req.formData().catch(() => null);
  if (!form) return fail("Bad upload");
  const title = String(form.get("title") ?? "").trim().slice(0, 80);
  const description = String(form.get("description") ?? "").trim().slice(0, 2000);
  const tags = cleanTags(String(form.get("tags") ?? ""));
  if (title.length < 3) return fail("Give your project a title of at least 3 characters.");
  const files = form.getAll("images").filter((f): f is File => f instanceof File).slice(0, 12);
  if (!files.length) return fail("Add at least one screen image.");
  const bufs: ArrayBuffer[] = [];
  for (const f of files) {
    if (f.size > 3_000_000) return fail("Each screen image must be under 3 MB.");
    const b = await f.arrayBuffer();
    if (readPicture(b)?.type !== "png") return fail("A screen image is damaged, too large, or not a PNG.");
    bufs.push(b);
  }
  // A small copy of the first screen, for lists. Not every browser can make one.
  const file = form.get("small"), copy = file instanceof File && file.size < 500_000 ? await file.arrayBuffer() : null, kind = copy && readPicture(copy);
  const small = copy && kind && kind.type !== "jpg" && Math.max(kind.w, kind.h) <= 640 ? { copy, type: kind.type } : null;
  const existing = await first<{ id: string; images: string; owner_id: string; hidden: number; size: number }>("SELECT id, images, owner_id, hidden, size FROM posts WHERE project_id = ?", id);
  if (existing && existing.owner_id !== user.id) return fail("Someone else published this project. Duplicate it to publish your own.", 403);
  const postId = existing?.id ?? newId(10), size = bufs.reduce((n, b) => n + b.byteLength, Buffer.byteLength(shared) + (small?.copy.byteLength ?? 0));
  // The pictures are kept before the post that shows them, so a full account is turned away before that.
  const was = existing?.size ?? 0;
  if (size > was && (await usedBy(user.id)) + size - was > STORAGE) return fullFor(true);
  const old = existing ? (JSON.parse(existing.images) as string[]).filter(k => !k.startsWith("/")) : [];
  const media = bufs.map((b, i) => ({ key: `posts/${postId}/${i + 1}-${newId(8)}.png`, body: b, type: "image/png" }));
  if (small) media.push({ key: `posts/${postId}/small-${newId(8)}.${small.type}`, body: small.copy, type: `image/${small.type}` });
  const keys = media.map(f => f.key), t = now();
  // With approval on, new and changed projects wait for an admin before anyone else sees them.
  const waits = (await settings()).approve && !user.owner, hidden = existing?.hidden === 1 ? 1 : waits ? 2 : (existing?.hidden ?? 0);
  const origin = !existing && meta.remixOf ? await first<{ id: string; owner_id: string }>("SELECT id, owner_id FROM posts WHERE id = ? AND hidden = 0", meta.remixOf) : null;
  await batch([toRemove(keys)]);
  for (const f of media) await putMedia(f.key, f.body, f.type);
  const done = await withinStorage(user.id, [inUse(keys), ...(existing
    ? [["UPDATE posts SET title = ?, description = ?, tags = ?, board_id = ?, board_label = ?, brand = ?, w = ?, h = ?, round = ?, images = ?, json = ?, size = ?, hidden = ?, updated_at = ? WHERE id = ?",
        title, description, tags, meta.boardId, meta.boardLabel, meta.brand, meta.w, meta.h, meta.round ? 1 : 0, JSON.stringify(keys), shared, size, hidden, t, postId], toRemove(old)]
    : [["INSERT INTO posts (id, project_id, owner_id, title, description, tags, board_id, board_label, brand, w, h, round, images, json, size, remix_of, hidden, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        postId, id, user.id, title, description, tags, meta.boardId, meta.boardLabel, meta.brand, meta.w, meta.h, meta.round ? 1 : 0, JSON.stringify(keys), shared, size, origin?.id ?? null, hidden, t, t],
       ...(origin ? [["UPDATE posts SET remixes = remixes + 1 WHERE id = ?", origin.id]] : [])]) as [string, ...unknown[]][]]);
  if (!done) {
    await removeMedia(keys);
    return fullFor(true);
  }
  await removeMedia(old);
  if (origin && !hidden) await notify(origin.owner_id, user.id, "remix", postId, title);
  return json({ ok: true, id: postId, url: `/community/${postId}`, waiting: hidden === 2 });
}
