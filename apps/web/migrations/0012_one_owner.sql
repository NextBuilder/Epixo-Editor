-- There is one owner, named in the deployed settings, and nobody else helps run the site. This table stays empty.
CREATE TRIGGER admins_closed BEFORE INSERT ON admins BEGIN SELECT RAISE(ABORT, 'Epixo has one owner and no other admins'); END;

-- Proof, made with a key that is not in this database, that the owner started this session and passed two-factor in it.
ALTER TABLE sessions ADD COLUMN owner_mark TEXT NOT NULL DEFAULT '';
ALTER TABLE sessions ADD COLUMN checked_mark TEXT NOT NULL DEFAULT '';
