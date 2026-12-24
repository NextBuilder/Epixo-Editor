CREATE TABLE teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- An invitation is a row without joined_at. It gives no access until the person accepts.
CREATE TABLE team_members (
  team_id TEXT NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL,
  joined_at INTEGER,
  PRIMARY KEY (team_id, user_id)
);
CREATE INDEX team_members_user ON team_members(user_id);

-- A shared project still belongs to its maker, and goes back to only them when the team is deleted.
ALTER TABLE projects ADD COLUMN team_id TEXT REFERENCES teams(id) ON DELETE SET NULL;
-- Goes up with every save, so nobody saves over a version they have not seen.
ALTER TABLE projects ADD COLUMN rev INTEGER NOT NULL DEFAULT 1;
ALTER TABLE projects ADD COLUMN saved_by TEXT;
-- Names the last save, so an editor that lost the answer can tell its own save from someone else's.
ALTER TABLE projects ADD COLUMN save_key TEXT NOT NULL DEFAULT '';
CREATE INDEX projects_team ON projects(team_id, updated_at DESC);

-- Widgets saved for reuse, in a maker's own library or in a team's.
CREATE TABLE parts (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  team_id TEXT REFERENCES teams(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  w INTEGER NOT NULL,
  h INTEGER NOT NULL,
  json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX parts_owner ON parts(owner_id, created_at DESC);
CREATE INDEX parts_team ON parts(team_id, created_at DESC);

-- Names from before they were tidied at sign-in.
UPDATE users SET name = trim(name) WHERE name != trim(name);
