import type { Badge } from "@/components/tick";
import { all, badgeSql } from "./server";

export type Comment = { id: string; body: string; created_at: number; handle: string; name: string; avatar: string | null; badge: Badge; user_id: string };

export const listComments = async (post: string) =>
  all<Comment>(`SELECT c.id, c.body, c.created_at, u.handle, u.name, u.avatar, ${await badgeSql()}, u.id AS user_id FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? AND c.hidden = 0 AND u.suspended_at IS NULL ORDER BY c.created_at ASC LIMIT 300`, post);
