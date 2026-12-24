import { guard, json } from "@/lib/server";
import { listProjects } from "@/lib/teams";

// The maker's own projects, and those shared with their teams.
export async function GET(req: Request) {
  const g = await guard(req, { auth: true });
  if (g.error) return g.error;
  return json({ projects: await listProjects(g.user!.id, "all") });
}
