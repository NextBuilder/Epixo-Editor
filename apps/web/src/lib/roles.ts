export type Role = "owner" | "editor" | "viewer";
export const ROLES: [Role, string, string][] = [
  ["owner", "Owner", "Manages the team"],
  ["editor", "Can edit", "Changes projects and the library"],
  ["viewer", "Can view", "Opens projects and copies them"],
];

export const canEdit = (role: Role | null | undefined) => role === "owner" || role === "editor";
