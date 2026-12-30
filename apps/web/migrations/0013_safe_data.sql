-- How many bytes each account keeps here: projects, their versions, library parts and published projects. The database counts
-- by itself, so no way of saving can be forgotten. The limit is STORAGE in src/lib/storage.ts.
ALTER TABLE users ADD COLUMN used INTEGER NOT NULL DEFAULT 0;
-- The project inside a published post, and its pictures.
ALTER TABLE posts ADD COLUMN size INTEGER NOT NULL DEFAULT 0;
UPDATE posts SET size = octet_length(json);

UPDATE users SET used =
  (SELECT IFNULL(SUM(octet_length(json)), 0) FROM projects WHERE owner_id = users.id)
  + (SELECT IFNULL(SUM(v.size), 0) FROM versions v JOIN projects p ON p.id = v.project_id WHERE p.owner_id = users.id)
  + (SELECT IFNULL(SUM(octet_length(json)), 0) FROM parts WHERE owner_id = users.id)
  + (SELECT IFNULL(SUM(size), 0) FROM posts WHERE owner_id = users.id);

CREATE TRIGGER projects_used_new AFTER INSERT ON projects BEGIN
  UPDATE users SET used = used + octet_length(NEW.json) WHERE id = NEW.owner_id;
END;
CREATE TRIGGER projects_used_saved AFTER UPDATE OF json ON projects WHEN octet_length(NEW.json) != octet_length(OLD.json) BEGIN
  UPDATE users SET used = used + octet_length(NEW.json) - octet_length(OLD.json) WHERE id = NEW.owner_id;
END;
CREATE TRIGGER projects_used_moved AFTER UPDATE OF owner_id ON projects WHEN NEW.owner_id != OLD.owner_id BEGIN
  UPDATE users SET used = used - octet_length(NEW.json) - (SELECT IFNULL(SUM(size), 0) FROM versions WHERE project_id = NEW.id) WHERE id = OLD.owner_id;
  UPDATE users SET used = used + octet_length(NEW.json) + (SELECT IFNULL(SUM(size), 0) FROM versions WHERE project_id = NEW.id) WHERE id = NEW.owner_id;
END;
-- The versions go first, while the project still says whose they are.
CREATE TRIGGER projects_used_gone BEFORE DELETE ON projects BEGIN
  DELETE FROM versions WHERE project_id = OLD.id;
  UPDATE users SET used = used - octet_length(OLD.json) WHERE id = OLD.owner_id;
END;

CREATE TRIGGER versions_used_new AFTER INSERT ON versions BEGIN
  UPDATE users SET used = used + NEW.size WHERE id = (SELECT owner_id FROM projects WHERE id = NEW.project_id);
END;
CREATE TRIGGER versions_used_gone AFTER DELETE ON versions BEGIN
  UPDATE users SET used = used - OLD.size WHERE id = (SELECT owner_id FROM projects WHERE id = OLD.project_id);
END;

CREATE TRIGGER parts_used_new AFTER INSERT ON parts BEGIN
  UPDATE users SET used = used + octet_length(NEW.json) WHERE id = NEW.owner_id;
END;
-- Parts never change once saved, but a long one comes back from a backup in pieces.
CREATE TRIGGER parts_used_saved AFTER UPDATE OF json ON parts WHEN octet_length(NEW.json) != octet_length(OLD.json) BEGIN
  UPDATE users SET used = used + octet_length(NEW.json) - octet_length(OLD.json) WHERE id = NEW.owner_id;
END;
CREATE TRIGGER parts_used_moved AFTER UPDATE OF owner_id ON parts WHEN NEW.owner_id != OLD.owner_id BEGIN
  UPDATE users SET used = used - octet_length(NEW.json) WHERE id = OLD.owner_id;
  UPDATE users SET used = used + octet_length(NEW.json) WHERE id = NEW.owner_id;
END;
CREATE TRIGGER parts_used_gone AFTER DELETE ON parts BEGIN
  UPDATE users SET used = used - octet_length(OLD.json) WHERE id = OLD.owner_id;
END;

CREATE TRIGGER posts_used_new AFTER INSERT ON posts BEGIN
  UPDATE users SET used = used + NEW.size WHERE id = NEW.owner_id;
END;
CREATE TRIGGER posts_used_changed AFTER UPDATE OF size ON posts WHEN NEW.size != OLD.size BEGIN
  UPDATE users SET used = used + NEW.size - OLD.size WHERE id = NEW.owner_id;
END;
CREATE TRIGGER posts_used_gone AFTER DELETE ON posts BEGIN
  UPDATE users SET used = used - OLD.size WHERE id = OLD.owner_id;
END;

-- Uploaded files that no row uses: written before the row that shows them, or waiting to be deleted. The hourly job
-- removes them. It is not backed up, because an old list would name files that are in use again.
CREATE TABLE leftovers (key TEXT PRIMARY KEY, at INTEGER NOT NULL);

-- When a backup was last opened to prove that it still can be, and how many pictures it leaves out.
ALTER TABLE backups ADD COLUMN opened_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE backups ADD COLUMN pictures INTEGER NOT NULL DEFAULT 0;
UPDATE backups SET opened_at = unixepoch();

-- What broke in people's browsers, counted by day: the kind of fault and where in our code, never who or what they made.
CREATE TABLE browser_errors (day TEXT NOT NULL, page TEXT NOT NULL, kind TEXT NOT NULL, place TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, page, kind, place)) WITHOUT ROWID;
