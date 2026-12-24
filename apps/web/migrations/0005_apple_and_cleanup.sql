ALTER TABLE users ADD COLUMN apple_id TEXT;
CREATE UNIQUE INDEX users_apple ON users(apple_id);

-- The hourly clean-up deletes by these columns.
CREATE INDEX rate_reset ON rate(reset_at);
CREATE INDEX sessions_expires ON sessions(expires_at);
