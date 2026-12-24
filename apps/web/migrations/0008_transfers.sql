-- Who a project is being handed to. Empty again as soon as they accept or decline, so nothing about it is kept.
ALTER TABLE projects ADD COLUMN to_user TEXT REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX projects_to ON projects(to_user) WHERE to_user IS NOT NULL;
