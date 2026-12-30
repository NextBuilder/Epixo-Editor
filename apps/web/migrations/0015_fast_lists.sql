-- Community, Makers and search answer from indexes, however many projects there are. Everything here is worked out from other
-- columns by the database itself, so no way of saving can forget it. A backup leaves it out, and restoring counts it again.

-- What "Top" sorts by.
ALTER TABLE posts ADD COLUMN score INTEGER GENERATED ALWAYS AS (likes * 3 + remixes * 5) VIRTUAL;
-- What "Trending" sorts by: when it was featured, or else a rank that fades with age. src/lib/rank.ts works it out every hour.
-- A new project starts with the rank of one that nobody has seen yet.
ALTER TABLE posts ADD COLUMN hot REAL NOT NULL DEFAULT 0.25;
UPDATE posts SET hot = CASE WHEN featured_at IS NOT NULL THEN featured_at
  ELSE (likes * 3 + remixes * 5 + comments * 2 + views * 0.05 + 1) / (((unixepoch() - created_at) / 3600.0 + 2) * ((unixepoch() - created_at) / 3600.0 + 2)) END;

-- The id settles equal ranks, which every new project has until the next hour. Without it, all of those would be sorted for each visit.
CREATE INDEX posts_hot ON posts(hidden, hot DESC, id DESC);
CREATE INDEX posts_top ON posts(hidden, score DESC, created_at DESC);
CREATE INDEX posts_brand_hot ON posts(brand, hidden, hot DESC, id DESC);
CREATE INDEX posts_brand_top ON posts(brand, hidden, score DESC, created_at DESC);
CREATE INDEX posts_brand_new ON posts(brand, hidden, created_at DESC);
CREATE INDEX posts_board_top ON posts(board_id, hidden, score DESC, created_at DESC);
CREATE INDEX posts_owner_likes ON posts(owner_id, hidden, likes DESC, created_at DESC);
CREATE INDEX posts_owner_new ON posts(owner_id, hidden, created_at DESC);
-- Everything the hourly job and the lists read that stands behind the design in a row, so neither has to read past designs.
CREATE INDEX posts_rank ON posts(id, hidden, created_at, likes, remixes, comments, views, featured_at, hot);

-- How many projects each brand has.
CREATE TABLE brand_counts (brand TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID;
INSERT INTO brand_counts (brand, n) SELECT brand, COUNT(*) FROM posts WHERE hidden = 0 AND brand IS NOT NULL GROUP BY brand;

-- What each maker has published, and what others made of it.
ALTER TABLE users ADD COLUMN made_posts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN made_likes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN made_remixes INTEGER NOT NULL DEFAULT 0;
UPDATE users SET (made_posts, made_likes, made_remixes) = (SELECT COUNT(*), IFNULL(SUM(likes), 0), IFNULL(SUM(remixes), 0) FROM posts WHERE owner_id = users.id AND hidden = 0)
  WHERE id IN (SELECT owner_id FROM posts);
CREATE INDEX users_makers ON users(hire_open DESC, made_likes DESC, made_posts DESC) WHERE suspended_at IS NULL AND (made_posts > 0 OR hire_open = 1);

-- The words people search for, cut into groups of three letters so that parts of words are found too. The space at the end
-- makes a group of the last two letters. Tags and skills stand between commas, so a whole one can be asked for.
CREATE VIRTUAL TABLE post_words USING fts5(title, description, tags, board, handle, content = '', contentless_delete = 1, tokenize = 'trigram');
CREATE VIRTUAL TABLE post_terms USING fts5vocab(post_words, 'row');
INSERT INTO post_words (rowid, title, description, tags, board, handle)
  SELECT p.rowid, p.title || ' ', p.description || ' ', ',' || p.tags || ',', IFNULL(p.board_label, '') || ' ', u.handle || ' ' FROM posts p JOIN users u ON u.id = p.owner_id;
CREATE VIRTUAL TABLE maker_words USING fts5(name, handle, headline, skills, location, types, content = '', contentless_delete = 1, tokenize = 'trigram');
CREATE VIRTUAL TABLE maker_terms USING fts5vocab(maker_words, 'row');
INSERT INTO maker_words (rowid, name, handle, headline, skills, location, types)
  SELECT rowid, name || ' ', handle || ' ', headline || ' ', ',' || skills || ',', location || ' ', ',' || hire_types || ',' FROM users WHERE made_posts > 0 OR hire_open = 1;

CREATE TRIGGER posts_made_new AFTER INSERT ON posts BEGIN
  INSERT INTO post_words (rowid, title, description, tags, board, handle)
    SELECT NEW.rowid, NEW.title || ' ', NEW.description || ' ', ',' || NEW.tags || ',', IFNULL(NEW.board_label, '') || ' ', handle || ' ' FROM users WHERE id = NEW.owner_id;
  UPDATE users SET made_posts = made_posts + 1, made_likes = made_likes + NEW.likes, made_remixes = made_remixes + NEW.remixes WHERE id = NEW.owner_id AND NEW.hidden = 0;
  INSERT INTO brand_counts (brand, n) SELECT NEW.brand, 1 WHERE NEW.hidden = 0 AND NEW.brand IS NOT NULL ON CONFLICT (brand) DO UPDATE SET n = n + 1;
END;
CREATE TRIGGER posts_made_gone AFTER DELETE ON posts BEGIN
  DELETE FROM post_words WHERE rowid = OLD.rowid;
  UPDATE users SET made_posts = made_posts - 1, made_likes = made_likes - OLD.likes, made_remixes = made_remixes - OLD.remixes WHERE id = OLD.owner_id AND OLD.hidden = 0;
  UPDATE brand_counts SET n = n - 1 WHERE brand = OLD.brand AND OLD.hidden = 0;
END;
CREATE TRIGGER posts_made_changed AFTER UPDATE OF hidden, likes, remixes, owner_id ON posts
  WHEN NEW.hidden != OLD.hidden OR NEW.likes != OLD.likes OR NEW.remixes != OLD.remixes OR NEW.owner_id != OLD.owner_id BEGIN
  UPDATE users SET made_posts = made_posts - 1, made_likes = made_likes - OLD.likes, made_remixes = made_remixes - OLD.remixes WHERE id = OLD.owner_id AND OLD.hidden = 0;
  UPDATE users SET made_posts = made_posts + 1, made_likes = made_likes + NEW.likes, made_remixes = made_remixes + NEW.remixes WHERE id = NEW.owner_id AND NEW.hidden = 0;
END;
CREATE TRIGGER posts_brand_changed AFTER UPDATE OF hidden, brand ON posts WHEN NEW.hidden != OLD.hidden OR NEW.brand IS NOT OLD.brand BEGIN
  UPDATE brand_counts SET n = n - 1 WHERE brand = OLD.brand AND OLD.hidden = 0;
  INSERT INTO brand_counts (brand, n) SELECT NEW.brand, 1 WHERE NEW.hidden = 0 AND NEW.brand IS NOT NULL ON CONFLICT (brand) DO UPDATE SET n = n + 1;
END;
CREATE TRIGGER posts_words_changed AFTER UPDATE OF title, description, tags, board_label, owner_id ON posts
  WHEN NEW.title != OLD.title OR NEW.description != OLD.description OR NEW.tags != OLD.tags OR NEW.board_label IS NOT OLD.board_label OR NEW.owner_id != OLD.owner_id BEGIN
  DELETE FROM post_words WHERE rowid = OLD.rowid;
  INSERT INTO post_words (rowid, title, description, tags, board, handle)
    SELECT NEW.rowid, NEW.title || ' ', NEW.description || ' ', ',' || NEW.tags || ',', IFNULL(NEW.board_label, '') || ' ', handle || ' ' FROM users WHERE id = NEW.owner_id;
END;

CREATE TRIGGER users_words_new AFTER INSERT ON users WHEN NEW.made_posts > 0 OR NEW.hire_open = 1 BEGIN
  INSERT INTO maker_words (rowid, name, handle, headline, skills, location, types)
    VALUES (NEW.rowid, NEW.name || ' ', NEW.handle || ' ', NEW.headline || ' ', ',' || NEW.skills || ',', NEW.location || ' ', ',' || NEW.hire_types || ',');
END;
CREATE TRIGGER users_words_gone AFTER DELETE ON users BEGIN
  DELETE FROM maker_words WHERE rowid = OLD.rowid;
END;
-- Only people listed on the Makers page are in its search: those who published something or are open to work.
CREATE TRIGGER users_words_changed AFTER UPDATE OF name, handle, headline, skills, location, hire_types, hire_open, made_posts ON users
  WHEN NEW.name != OLD.name OR NEW.handle != OLD.handle OR NEW.headline != OLD.headline OR NEW.skills != OLD.skills OR NEW.location != OLD.location OR NEW.hire_types != OLD.hire_types
    OR (NEW.made_posts > 0 OR NEW.hire_open = 1) != (OLD.made_posts > 0 OR OLD.hire_open = 1) BEGIN
  DELETE FROM maker_words WHERE rowid = OLD.rowid;
  INSERT INTO maker_words (rowid, name, handle, headline, skills, location, types)
    SELECT NEW.rowid, NEW.name || ' ', NEW.handle || ' ', NEW.headline || ' ', ',' || NEW.skills || ',', NEW.location || ' ', ',' || NEW.hire_types || ',' WHERE NEW.made_posts > 0 OR NEW.hire_open = 1;
END;
CREATE TRIGGER users_handle_changed AFTER UPDATE OF handle ON users WHEN NEW.handle != OLD.handle BEGIN
  DELETE FROM post_words WHERE rowid IN (SELECT rowid FROM posts WHERE owner_id = NEW.id);
  INSERT INTO post_words (rowid, title, description, tags, board, handle)
    SELECT rowid, title || ' ', description || ' ', ',' || tags || ',', IFNULL(board_label, '') || ' ', NEW.handle || ' ' FROM posts WHERE owner_id = NEW.id;
END;
