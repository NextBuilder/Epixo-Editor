import { first } from "@/lib/server";

export type Linked = { name: string; board_id: string | null; board_label: string | null; w: number; h: number; screens: number; updated_at: number; by: string; handle: string; avatar: string | null; json: string };

// The project behind a private link, or null when the link was turned off or its maker is suspended.
export async function linkedProject(key: string) {
  if (!/^[a-z0-9]{24}$/.test(key)) return null;
  return first<Linked>("SELECT p.name, p.board_id, p.board_label, p.w, p.h, p.screens, p.updated_at, u.name AS by, u.handle, u.avatar, p.json FROM projects p JOIN users u ON u.id = p.owner_id WHERE p.link = ? AND u.suspended_at IS NULL", key);
}
