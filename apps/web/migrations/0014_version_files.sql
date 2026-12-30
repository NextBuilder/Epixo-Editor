-- A day after it is made, an earlier version of a project moves to file storage (R2). Its name, date, size and the person who
-- made it stay here, and "file" says where the project itself went.
ALTER TABLE versions ADD COLUMN file TEXT NOT NULL DEFAULT '';
CREATE INDEX versions_here ON versions(at) WHERE file = '';

-- The database lists the file of a deleted version by itself, however it was deleted. The file stays for 30 more days, as long
-- as a backup that names it.
CREATE TRIGGER versions_file_gone AFTER DELETE ON versions WHEN OLD.file != '' BEGIN
  INSERT INTO leftovers (key, at) VALUES (OLD.file, unixepoch() + 2592000) ON CONFLICT (key) DO UPDATE SET at = excluded.at;
END;
-- A version that has moved, or came back from a backup, needs its file again.
CREATE TRIGGER versions_file_new AFTER INSERT ON versions WHEN NEW.file != '' BEGIN
  DELETE FROM leftovers WHERE key = NEW.file;
END;
CREATE TRIGGER versions_file_moved AFTER UPDATE OF file ON versions WHEN NEW.file != '' BEGIN
  DELETE FROM leftovers WHERE key = NEW.file;
END;
