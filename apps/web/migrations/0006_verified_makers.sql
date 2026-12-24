-- Set by an admin only. It shows a green tick beside the maker's name.
ALTER TABLE users ADD COLUMN verified INTEGER NOT NULL DEFAULT 0;
