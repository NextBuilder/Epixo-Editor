import { removeMedia, toRemove } from "./media";
import { all, batch, run } from "./server";
import { leaveAllTeams } from "./teams";

const files = (images: string) => (JSON.parse(images) as string[]).filter(k => !k.startsWith("/"));

export async function deletePost(id: string, images: string) {
  const keys = files(images);
  await batch([["DELETE FROM posts WHERE id = ?", id], toRemove(keys)]);
  await removeMedia(keys);
}

// Removes an account and everything in it: projects, posts and their images, comments, likes, follows and connections.
export async function deleteAccount(u: { id: string; avatar: string | null }) {
  await leaveAllTeams(u.id);
  const posts = await all<{ images: string }>("SELECT images FROM posts WHERE owner_id = ?", u.id);
  const keys = posts.flatMap(p => files(p.images));
  if (u.avatar?.startsWith("/api/media/avatars/")) keys.push(u.avatar.slice("/api/media/".length));
  await run("DELETE FROM ai_usage WHERE user_id = ?", u.id).catch(() => {});
  await batch([["DELETE FROM users WHERE id = ?", u.id], toRemove(keys)]);
  await removeMedia(keys);
}
