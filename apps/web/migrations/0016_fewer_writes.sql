-- The free Cloudflare plan allows 100,000 written rows a day, and every index a change touches counts as one more.

-- All totals of a day in one row: {"request": 12, "visit": 3}. The older ones stay in "counts". The row named "views" holds the
-- views of projects that the hourly job has not added to them yet: {"<project>": 4}.
CREATE TABLE totals (day TEXT PRIMARY KEY, n TEXT NOT NULL) WITHOUT ROWID;

-- Most projects belong to no team, and then saving one does not touch this index any more.
DROP INDEX projects_team;
CREATE INDEX projects_team ON projects(team_id, updated_at DESC) WHERE team_id IS NOT NULL;
