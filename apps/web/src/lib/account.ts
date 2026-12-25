import { deleteMedia } from "./media";
import { all, run } from "./server";
import { leaveAllTeams } from "./teams";

export async function deletePost(id: string, images: string) {
  await run("DELETE FROM posts WHERE id = ?", id);
  for (const k of JSON.parse(images) as string[]) await deleteMedia(k).catch(() => {});
}

// Removes an account and everything in it: projects, posts and their images, comments, likes, follows and connections.
export async function deleteAccount(u: { id: string; avatar: string | null }) {
  await leaveAllTeams(u.id);
  const posts = await all<{ images: string }>("SELECT images FROM posts WHERE owner_id = ?", u.id);
  for (const p of posts) for (const k of JSON.parse(p.images) as string[]) await deleteMedia(k).catch(() => {});
  if (u.avatar?.startsWith("/api/media/avatars/")) await deleteMedia(u.avatar.slice("/api/media/".length)).catch(() => {});
  await run("DELETE FROM ai_usage WHERE user_id = ?", u.id).catch(() => {});
  await run("DELETE FROM users WHERE id = ?", u.id);
}
