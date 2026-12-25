-- Who helps run the site. The owner is not here: ownership comes only from OWNER_GITHUB_ID in the deployed settings,
-- so nothing in this database can grant it.
CREATE TABLE admins (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Admin',
  permissions TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
UPDATE users SET role = 'user' WHERE role != 'user';

-- The two-factor secret is encrypted with a key that is not in this database. Recovery codes are kept as fingerprints.
CREATE TABLE two_factor (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  secret TEXT NOT NULL,
  confirmed_at INTEGER,
  last_step INTEGER NOT NULL DEFAULT 0,
  codes TEXT NOT NULL DEFAULT '[]'
);

ALTER TABLE sessions ADD COLUMN created_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN seen_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN agent TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN place TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN checked_at INTEGER NOT NULL DEFAULT 0;

ALTER TABLE users ADD COLUMN suspended_at INTEGER;
ALTER TABLE users ADD COLUMN suspend_note TEXT NOT NULL DEFAULT '';
CREATE INDEX users_new ON users(created_at DESC);
-- hidden: 0 shown, 1 hidden, 2 waiting for approval.
ALTER TABLE posts ADD COLUMN featured_at INTEGER;
CREATE INDEX reports_post ON reports(post_id);

CREATE TABLE badges (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE TABLE user_badges (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_id TEXT NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, badge_id)
);
CREATE INDEX user_badges_badge ON user_badges(badge_id);

CREATE TABLE announcements (
  id TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '',
  link_label TEXT NOT NULL DEFAULT '',
  live INTEGER NOT NULL DEFAULT 1,
  ends_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);

-- Every change an admin makes. The database itself refuses to change or remove a line.
CREATE TABLE audit (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  actor_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX audit_actor ON audit(actor_id, id DESC);
CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT, 'The audit log cannot be changed'); END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT, 'The audit log cannot be changed'); END;

CREATE TABLE security_events (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,
  kind TEXT NOT NULL,
  who TEXT NOT NULL DEFAULT '',
  place TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX security_at ON security_events(at);

-- Daily totals only. Nothing here says who did what.
CREATE TABLE counts (day TEXT NOT NULL, name TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (day, name)) WITHOUT ROWID;
CREATE TABLE active_days (day TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY (day, user_id)) WITHOUT ROWID;
CREATE INDEX active_user ON active_days(user_id);

CREATE TABLE backups (id TEXT PRIMARY KEY, at INTEGER NOT NULL, parts INTEGER NOT NULL, bytes INTEGER NOT NULL, rows INTEGER NOT NULL, made_by TEXT NOT NULL);
CREATE INDEX backups_at ON backups(at DESC);
