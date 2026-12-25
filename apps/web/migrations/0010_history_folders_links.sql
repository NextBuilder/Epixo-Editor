-- Folders are only names, so an empty one needs no row of its own.
ALTER TABLE projects ADD COLUMN folder TEXT NOT NULL DEFAULT '';
-- Anyone who has this key can look at the project. Empty means nobody but its maker and team.
ALTER TABLE projects ADD COLUMN link TEXT;
CREATE UNIQUE INDEX projects_link ON projects(link) WHERE link IS NOT NULL;

-- Earlier states of a project. One with a name is kept until someone deletes it.
CREATE TABLE versions (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  saved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL DEFAULT '',
  screens INTEGER NOT NULL DEFAULT 1,
  size INTEGER NOT NULL,
  json TEXT NOT NULL
);
CREATE INDEX versions_project ON versions(project_id, at DESC);
