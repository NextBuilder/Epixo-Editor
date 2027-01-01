// The account's own code and the backups, run against a real SQLite database with every migration applied.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";

const LIB = new URL("../../apps/web/src/lib/", import.meta.url), site = { db: null };
registerHooks({
  resolve(name, from, next) {
    if (name === "@opennextjs/cloudflare") return { url: "data:text/javascript,export const getCloudflareContext = async () => ({ env: globalThis.EPIXO_ENV })", shortCircuit: true };
    if (name === "next/headers") return { url: "data:text/javascript,export const cookies = async () => ({}); export const headers = async () => new Headers()", shortCircuit: true };
    if (name.startsWith("@/lib/")) return next(new URL(name.slice(6) + ".ts", LIB).href, from);
    if (/^\.\/[a-z-]+$/.test(name) && from.parentURL?.includes("/apps/web/src/lib/")) return next(name + ".ts", from);
    return next(name, from);
  },
});

// Works like the live database: a list of steps happens as a whole or not at all, one list at a time.
function open() {
  const db = new DatabaseSync(":memory:"), folder = new URL("../../apps/web/migrations/", import.meta.url);
  for (const f of fs.readdirSync(folder).filter(f => f.endsWith(".sql")).sort()) db.exec(fs.readFileSync(new URL(f, folder), "utf8"));
  const step = (sql, ...args) => ({
    bind: (...a) => step(sql, ...a),
    now() { const s = db.prepare(sql); if (s.columns().length) return { results: s.all(...args), meta: { changes: 0 } }; const r = s.run(...args); return { results: [], meta: { changes: Number(r.changes) } }; },
    async all() { await null; return this.now(); },
    async run() { await null; return this.now(); },
    async first() { await null; return this.now().results[0] ?? null; },
  });
  globalThis.EPIXO_ENV = { DB: { prepare: sql => step(sql), async batch(steps) { await null; db.exec("BEGIN"); try { const out = steps.map(s => s.now()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } } } };
  return site.db = db;
}
const { STORAGE, storageOf, usedBy, withinStorage } = await import(new URL("storage.ts", LIB));
const { keepBefore, makeRoom } = await import(new URL("versions.ts", LIB));
const { checkBackup, dropBackup, makeBackup, readBackup } = await import(new URL("backup.ts", LIB));
const { moveVersions, openVersion } = await import(new URL("archive.ts", LIB));
const { inUse, sweep, toRemove } = await import(new URL("leftovers.ts", LIB));
const core = createRequire(import.meta.url)("../../apps/editor/core.js");
const { deleteAccount, deletePost, everythingOf } = await import(new URL("account.ts", LIB));
const { leaveAllTeams, removeMember } = await import(new URL("teams.ts", LIB));

const MB = 1024 * 1024, text = n => "x".repeat(n);
const person = id => site.db.prepare("INSERT INTO users (id, handle, name, created_at) VALUES (?, ?, ?, 1)").run(id, id, id);
const add = (id, owner, n, more = {}) => [`INSERT INTO projects (id, owner_id, name, w, h, json, created_at, updated_at, team_id) VALUES (?, ?, 'P', 1, 1, ?, 1, 1, ?)`, id, owner, text(n), more.team ?? null];
const save = (id, rev, n, force) => [keepBefore(id, rev, 1e6 + rev * 1000, n, force), ["UPDATE projects SET json = ?, updated_at = ?, rev = rev + 1 WHERE id = ? AND rev = ? RETURNING rev", text(n), 1e6 + rev * 1000, id, rev], makeRoom(id)];
// The running total must always equal what is really there.
async function exact(id) {
  const s = await storageOf(id);
  assert.equal(s.used, s.projects + s.versions + s.library + s.published, `the total for ${id} is wrong: ${JSON.stringify(s)}`);
  return s.used;
}

test("saves sent together stop at the limit, and the last good version is still there", async () => {
  open(); person("a");
  const done = await Promise.all(Array.from({ length: 90 }, (_, i) => withinStorage("a", [add(`p${i}`, "a", 1.4 * MB)])));
  assert.equal(done.filter(Boolean).length, Math.floor(100 / 1.4));
  const full = await exact("a");
  assert.ok(full <= STORAGE);
  // Making a project larger is refused and changes nothing. Making it smaller still works.
  assert.equal(await withinStorage("a", save("p0", 1, 3 * MB)), null);
  assert.deepEqual({ ...site.db.prepare("SELECT rev, length(json) AS n FROM projects WHERE id = 'p0'").get() }, { rev: 1, n: Math.floor(1.4 * MB) });
  assert.equal(await usedBy("a"), full);
  assert.ok(await withinStorage("a", save("p0", 1, 1000)));
  assert.ok((await exact("a")) <= STORAGE);
});

test("an account without room keeps saving, and only the extra old versions stop", async () => {
  open(); person("a");
  await withinStorage("a", [add("big", "a", 97 * MB)]);
  await withinStorage("a", [add("p", "a", MB)]);
  const versions = () => site.db.prepare("SELECT COUNT(*) AS n FROM versions WHERE project_id = 'p'").get().n;
  assert.ok(await withinStorage("a", save("p", 1, MB)));
  assert.equal(versions(), 1);
  assert.ok(await withinStorage("a", save("p", 2, MB + 10)));
  assert.equal(versions(), 1, "an extra version was kept without room for it");
  assert.equal(await withinStorage("a", save("p", 3, MB, true)), null, "a version that had to be kept was dropped");
  await exact("a");
});

test("the total follows every way work comes, moves and goes", async () => {
  const db = open(); ["a", "b", "c"].forEach(person);
  db.exec("INSERT INTO teams (id, name, created_at) VALUES ('t', 'T', 1); INSERT INTO team_members (team_id, user_id, role, created_at, joined_at) VALUES ('t', 'a', 'owner', 1, 1), ('t', 'b', 'editor', 1, 1)");
  await withinStorage("b", [add("s", "b", 5000, { team: "t" }), add("own", "b", 700)]);
  await withinStorage("b", save("s", 1, 6000));
  db.prepare("INSERT INTO parts (id, owner_id, team_id, name, w, h, json, created_at) VALUES ('q', 'b', 't', 'Q', 1, 1, ?, 1)").run("é".repeat(50));
  db.exec("INSERT INTO posts (id, project_id, owner_id, title, w, h, images, json, size, created_at, updated_at) VALUES ('o', 'own', 'b', 'O', 1, 1, '[]', '{}', 900, 1, 1)");
  assert.equal(await exact("b"), 6000 + 5000 + 700 + 100 + 900);
  db.exec("UPDATE posts SET size = 400 WHERE id = 'o'");
  await exact("b");
  // Leaving: the team's owner takes the work over with its versions, and a copy without them stays.
  assert.equal(await removeMember("t", "b"), "a");
  assert.equal(await exact("a"), 11100);
  assert.equal(await exact("b"), 6000 + 700 + 100 + 400);
  db.exec("UPDATE projects SET owner_id = 'c' WHERE id = 's'");
  assert.equal(await exact("c"), 11000);
  assert.equal(await exact("a"), 100);
  db.exec("DELETE FROM projects WHERE id = 's'; DELETE FROM parts; DELETE FROM posts");
  for (const [id, left] of [["a", 0], ["b", 6700], ["c", 0]]) assert.equal(await exact(id), left);
  db.exec("DELETE FROM users WHERE id = 'b'");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM projects").get().n, 0);
});

test("leaving a team cannot push its owner past the limit, but deleting an account always works", async () => {
  const db = open(); ["a", "b"].forEach(person);
  db.exec("INSERT INTO teams (id, name, created_at) VALUES ('t', 'T', 1); INSERT INTO team_members (team_id, user_id, role, created_at, joined_at) VALUES ('t', 'a', 'owner', 1, 1), ('t', 'b', 'editor', 1, 1)");
  await withinStorage("a", [add("x", "a", 95 * MB)]);
  await withinStorage("b", [add("s", "b", 10 * MB, { team: "t" })]);
  assert.equal(await removeMember("t", "b"), false);
  assert.equal(db.prepare("SELECT owner_id FROM projects WHERE id = 's'").get().owner_id, "b");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM team_members").get().n, 2);
  await leaveAllTeams("b");
  assert.equal(db.prepare("SELECT owner_id FROM projects WHERE id = 's'").get().owner_id, "a");
  // Over the limit now, so nothing can grow and everything can shrink.
  assert.equal(await withinStorage("a", save("s", 1, 11 * MB)), null);
  assert.ok(await withinStorage("a", save("s", 1, 9 * MB)));
  await exact("a");
});

// Files, the way the site's storage keeps them.
const storage = () => { const files = new Map(); return { files, put: async (k, v) => void files.set(k, v), get: async k => files.get(k)?.slice().buffer ?? null, delete: async k => void files.delete(k) }; };
const TABLES = db => db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(t => t.name);

test("a download holds everything about someone, and deleting their account leaves nothing behind", async () => {
  const db = open(), q = (sql, ...a) => db.prepare(sql).run(...a);
  person("ann"); person("bob"); person("cat");
  for (const who of ["ann", "bob"]) q("INSERT INTO posts (id, owner_id, title, w, h, json, created_at, updated_at) VALUES (?, ?, 'T', 1, 1, '{}', 1, 1)", `post-${who}`, who);
  q("INSERT INTO projects (id, owner_id, name, w, h, json, created_at, updated_at) VALUES ('pr', 'ann', 'P', 1, 1, '{}', 1, 1)");
  q("INSERT INTO versions (id, project_id, at, saved_by, name, size, json) VALUES ('v', 'pr', 1, 'ann', 'First idea', 2, '{}')");
  q("INSERT INTO parts (id, owner_id, name, w, h, json, created_at) VALUES ('part', 'ann', 'Dial', 1, 1, '{}', 1)");
  q("INSERT INTO comments (id, post_id, user_id, body, created_at) VALUES ('c', 'post-bob', 'ann', 'Nice', 1)");
  for (const t of ["likes", "saves"]) q(`INSERT INTO ${t} (post_id, user_id, created_at) VALUES ('post-bob', 'ann', 1)`);
  q("INSERT INTO follows VALUES ('ann', 'bob', 1)");
  q("INSERT INTO hire_requests (id, to_user, from_user, name, email, message, created_at) VALUES ('h', 'bob', 'ann', 'Ann', 'ann@example.com', 'Hi', 1)");
  q("INSERT INTO reports VALUES ('r1', 'post-bob', 'ann', 'Copied', 1), ('r2', 'post-ann', 'bob', 'Spam', 1), ('r3', 'post-bob', 'cat', 'Spam', 1)");
  q("INSERT INTO ai_connections (id, token_hash, user_id, label, created_at) VALUES ('ai', 'x', 'ann', 'Claude', 1)");
  q("INSERT INTO notifications (id, user_id, kind, created_at) VALUES ('n', 'ann', 'like', 1)");
  q("INSERT INTO teams VALUES ('team', 'Lab', 1)"); q("INSERT INTO team_members (team_id, user_id, role, created_at, joined_at) VALUES ('team', 'ann', 'owner', 1, 1)");
  q("INSERT INTO sessions (id, user_id, expires_at, agent, place) VALUES ('hidden-session', 'ann', 9, 'Firefox', 'IN')"); q("INSERT INTO active_days VALUES ('2026-12-31', 'ann')");

  const file = await everythingOf({ ...db.prepare("SELECT * FROM users WHERE id = 'ann'").get(), session: "hidden-session" });
  for (const k of ["projects", "versions", "posts", "comments", "likes", "saves", "following", "hire_requests_sent", "ai_connections", "teams", "library", "notifications", "reports", "sign_ins", "active_days"]) assert.equal(file[k]?.length, 1, `${k} is missing from the download`);
  assert.doesNotMatch(JSON.stringify(file), /hidden-session|token_hash/);

  await deleteAccount({ id: "ann", avatar: null });
  const left = [];
  for (const { name } of db.prepare("SELECT name FROM pragma_table_list WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all())
    for (const row of db.prepare(`SELECT * FROM "${name}"`).all()) if (Object.values(row).some(v => typeof v === "string" && /\bann\b|post-ann/i.test(v))) left.push(name);
  assert.deepEqual(left, []);
  await deletePost("post-bob", "[]");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM reports").get().n, 0, "a report outlived its project");
});

test("a backup put into an empty database brings back every row, and its projects open", async () => {
  const db = open(), kv = storage();
  Object.assign(globalThis.EPIXO_ENV, { MEDIA_KV: kv, DATA_KEY: "k".repeat(64) });
  ["a", "b"].forEach(person);
  db.exec(`UPDATE users SET avatar = '/api/media/avatars/a/1.png' WHERE id = 'a'; INSERT INTO teams (id, name, created_at) VALUES ('t', 'It''s ours', 1);
    INSERT INTO team_members (team_id, user_id, role, created_at, joined_at) VALUES ('t', 'a', 'owner', 1, 1), ('t', 'b', 'editor', 1, 1);
    INSERT INTO totals (day, n) VALUES ('2026-01-03', '{"visit":7}');
    INSERT INTO counts (day, name, n) VALUES ('2026-01-01', 'visit', 5), ('2026-01-02', 'visit', 6);
    INSERT INTO settings (key, value, updated_at) VALUES ('approve', 'true', 1)`);
  // Real designs, one of them full of letters outside plain English and longer than a statement may be.
  const board = core.BOARDS.find(b => b.id === "waveshare-esp32-s3-touch-lcd-4-3"), made = Object.keys(core.TPL).slice(0, 40).map((key, i) => {
    const p = core.blank(board); p.name = `Design ${i} 'quoted' 🔥`; p.pid = `p${i}`;
    p.cur = core.addTemplate(p, key, board.w, board.h, board.round)[0].id;
    if (!i) p.note = "é🔥'\n".repeat(60_000);
    return p;
  });
  for (const p of made) {
    await withinStorage("a", [add(p.pid, p.pid === "p1" ? "b" : "a", 0)]);
    await withinStorage("a", [["UPDATE projects SET json = ?, team_id = 't' WHERE id = ?", JSON.stringify(p), p.pid]]);
  }
  await withinStorage("a", [keepBefore("p0", 1, 1e6, 1, true)]);
  db.prepare("INSERT INTO parts (id, owner_id, name, w, h, json, created_at) VALUES ('q', 'a', 'Q', 1, 1, ?, 1)").run(JSON.stringify(made[2]));
  db.prepare("INSERT INTO posts (id, project_id, owner_id, title, w, h, images, json, size, created_at, updated_at) VALUES ('o', 'p2', 'a', 'O', 1, 1, ?, ?, 777, 1, 1), ('o2', NULL, 'a', 'O', 1, 1, '[\"/designs/x.webp\"]', '{}', 2, 1, 1)").run('["posts/o/1-abc.png","posts/o/2-def.png"]', JSON.stringify(made[2]));
  const b = await makeBackup(globalThis.EPIXO_ENV, "a"), before = db;
  assert.equal(b.files, 3);
  let text = "";
  for (let n = 0; n < b.parts; n++) text += new TextDecoder().decode(await readBackup(globalThis.EPIXO_ENV, b.id, n));
  for (const p of ["avatars/a/1.png", "posts/o/1-abc.png", "posts/o/2-def.png"]) assert.ok(text.includes(`-- ${p}\n`), `${p} is not listed as missing`);

  for (const id of ["a", "b"]) await exact(id);
  const after = open();
  // Twice: putting back a backup only adds what is missing.
  for (let i = 0; i < 2; i++) after.exec(`BEGIN; ${text} COMMIT;`);
  const left = new Set(["backups"]);
  for (const t of TABLES(before)) if (!left.has(t)) assert.deepEqual(after.prepare(`SELECT * FROM "${t}"`).all(), before.prepare(`SELECT * FROM "${t}"`).all(), `${t} came back different`);
  assert.equal(after.prepare("PRAGMA foreign_key_check").all().length, 0);
  for (const id of ["a", "b"]) await exact(id);
  for (const p of made) assert.equal(core.cleanProject(JSON.parse(after.prepare("SELECT json FROM projects WHERE id = ?").get(p.pid).json)).screens.length, p.screens.length);
});

test("a table that is not backed up is left out on purpose", async () => {
  const db = open(), kept = fs.readFileSync(new URL("backup.ts", LIB), "utf8").match(/const TABLES = \[(.*?)\]/)[1];
  // Sign-ins and keys, things that only matter for a moment, the list of backups itself, and totals the database counts again.
  const out = ["active_days", "admins", "ai_connections", "backups", "brand_counts", "browser_errors", "leftovers", "rate", "security_events", "sessions", "two_factor"];
  assert.deepEqual(TABLES(db).filter(t => !kept.includes(`"${t}"`) && !/^(post|maker)_(words|terms)/.test(t)), out.filter(t => TABLES(db).includes(t)));
});

test("the hourly check notices a backup that no longer opens", async () => {
  const db = open(), kv = storage(), e = Object.assign(globalThis.EPIXO_ENV, { MEDIA_KV: kv, DATA_KEY: "k".repeat(64) }), opened = () => db.prepare("SELECT opened_at AS t FROM backups").get().t, quiet = console.error;
  person("a");
  const b = await makeBackup(e, "");
  db.exec("UPDATE backups SET opened_at = 5");
  console.error = () => {};
  try {
    await checkBackup({ ...e, DATA_KEY: "z".repeat(64) });
    assert.equal(opened(), 5, "another key opened it");
    const file = `backups/${b.id}/0`, good = kv.files.get(file), bad = good.slice(); bad[40] ^= 1;
    kv.files.set(file, bad);
    await checkBackup(e);
    assert.equal(opened(), 5, "a damaged one passed");
    kv.files.delete(file);
    await checkBackup(e);
    assert.equal(opened(), 5, "a missing one passed");
    kv.files.set(file, good);
    await checkBackup(e);
    assert.ok(opened() > 5);
    // Opening it costs processor time, so a healthy one is left alone for some hours.
    const read = kv.get; let asked = 0;
    kv.get = (...a) => (asked++, read.call(kv, ...a));
    for (const [hours, times] of [[1, 0], [5, 0], [6, 1]]) { asked = 0; db.prepare("UPDATE backups SET opened_at = unixepoch() - ?").run(hours * 3600); await checkBackup(e); assert.equal(asked, times, `${hours} hours later`); }
  } finally { console.error = quiet; }
});

test("files that never got a row, or lost theirs, are removed after an hour", async () => {
  const db = open(), kv = storage(), e = Object.assign(globalThis.EPIXO_ENV, { MEDIA_KV: kv });
  for (const k of ["posts/a/1.png", "posts/a/2.png", "posts/a/3.png"]) await kv.put(k, new Uint8Array(1));
  await e.DB.batch([toRemove(["posts/a/1.png", "posts/a/2.png", "posts/a/3.png"]), inUse(["posts/a/2.png"])].map(([sql, ...a]) => e.DB.prepare(sql).bind(...a)));
  await sweep(e);
  assert.equal(kv.files.size, 3, "removed too early");
  db.exec("UPDATE leftovers SET at = at - 7200 WHERE key != 'posts/a/3.png'");
  await sweep(e);
  assert.deepEqual([...kv.files.keys()], ["posts/a/2.png", "posts/a/3.png"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM leftovers").get().n, 1);
});

test("settings that cannot be read keep their last values, and close sign-up when there are none", async () => {
  const db = open(), quiet = console.error, server = await import(new URL("server.ts", LIB));
  console.error = () => {};
  try {
    db.exec("ALTER TABLE settings RENAME TO away");
    const s = await server.settings(true);
    assert.equal(s.sign_in, "owner");
    db.exec("ALTER TABLE away RENAME TO settings; INSERT INTO settings (key, value, updated_at) VALUES ('sign_in', '\"open\"', 1), ('comments', 'false', 1)");
    assert.deepEqual([(await server.settings(true)).sign_in, (await server.settings()).comments], ["open", false]);
    db.exec("ALTER TABLE settings RENAME TO away");
    assert.deepEqual([(await server.settings(true)).sign_in, (await server.settings(true)).comments], ["open", false]);
  } finally { console.error = quiet; }
});

test("a broken database is reported, never shown as an empty list or a missing page", async () => {
  const db = open(), posts = await import(new URL("posts.ts", LIB)), makers = await import(new URL("makers.ts", LIB)), notes = await import(new URL("notify.ts", LIB));
  person("a");
  const all = () => Promise.allSettled([posts.listPosts({}), posts.getPost("x"), posts.postBrands(), makers.getMaker("ann"), makers.listMakers({}), makers.makerCovers(["a"]), notes.listNotes("a")]);
  assert.ok((await all()).every(r => r.status === "fulfilled"));
  db.exec("PRAGMA foreign_keys = OFF; DROP TABLE posts; DROP TABLE users; DROP TABLE brand_counts");
  assert.deepEqual((await all()).map(r => r.status), Array(7).fill("rejected"));
});

// R2, as the site uses it: it takes text, gives it back as text or bytes, and deletes many files at once.
const r2 = () => {
  const files = new Map();
  return { files, put: async (k, v) => void files.set(k, v), delete: async k => [k].flat().forEach(x => files.delete(x)),
    get: async k => (files.has(k) ? { text: async () => String(files.get(k)), arrayBuffer: async () => new Uint8Array(files.get(k)).buffer } : null) };
};
const versionsOf = db => db.prepare("SELECT id, at, name, saved_by, screens, size, json, file FROM versions ORDER BY id").all();

test("versions over a day old move to R2, whole, and are counted as before", async () => {
  const db = open(), e = globalThis.EPIXO_ENV; person("a");
  await withinStorage("a", [add("p", "a", 10)]);
  const day = Math.floor(Date.now() / 1000) - 86400, put = db.prepare("INSERT INTO versions (id, project_id, at, saved_by, name, screens, size, json) VALUES (?, 'p', ?, 'a', ?, 1, octet_length(?4), ?4)");
  for (let i = 0; i < 250; i++) put.run(`v${i}`, day - 60 - i, `Version ${i}`, `{"n":${i},"s":"é🔥${"x".repeat(i % 50 ? 20 : 1_000_000)}"}`);
  put.run("young", day + 60, "", "{}");
  // One that is still coming back from a backup, a piece at a time.
  db.exec("INSERT INTO versions (id, project_id, at, screens, size, json) VALUES ('part', 'p', 1, 1, 100, 'half')");
  const before = versionsOf(db), used = await exact("a");

  await moveVersions(e);
  assert.deepEqual(versionsOf(db), before, "something changed without R2");
  const quiet = console.error, files = r2(), good = files.put; e.MEDIA = files; let n = 0;
  files.put = async (k, v) => { if (++n === 40) throw new Error("R2 is away"); return good(k, v); };
  await assert.rejects(moveVersions(e), /away/);
  assert.deepEqual(versionsOf(db), before, "a row changed before its file was there");
  files.put = good;
  while (db.prepare("SELECT COUNT(*) AS n FROM versions WHERE file = ''").get().n > 2) { n = files.files.size; await moveVersions(e); }

  for (const [i, v] of versionsOf(db).entries()) {
    const was = before[i], here = ["young", "part"].includes(v.id);
    assert.equal(v.file, here ? "" : `versions/${v.id}`);
    assert.equal(await openVersion(e, v), was.json);
    assert.deepEqual({ ...v, json: "", file: "" }, { ...was, json: "" });
  }
  assert.equal(await exact("a"), used);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM leftovers").get().n, 0);
  files.files.delete("versions/v3");
  await assert.rejects(openVersion(e, { json: "", file: "versions/v3" }), /missing/);
  console.error = quiet;
});

test("the file of a deleted version stays as long as a backup names it, and a backup brings it back", async () => {
  const db = open(), e = Object.assign(globalThis.EPIXO_ENV, { MEDIA: r2(), MEDIA_KV: storage(), DATA_KEY: "k".repeat(64) }); ["a", "b"].forEach(person);
  await withinStorage("a", [add("p", "a", 10), add("q", "a", 10)]);
  for (const [id, p] of [["v1", "p"], ["v2", "p"], ["v3", "q"]]) db.prepare("INSERT INTO versions (id, project_id, at, screens, size, json) VALUES (?, ?, 5, 1, 9, '{\"a\":123}')").run(id, p);
  db.exec("UPDATE versions SET size = octet_length(json)");
  await moveVersions(e);
  const files = e.MEDIA.files, count = () => [...files.keys()].filter(k => k.startsWith("versions/")).length;
  assert.equal(count(), 3);
  const b = await makeBackup(e, "");
  assert.equal(b.files, 3);
  assert.equal(e.MEDIA_KV.files.size, 0, "a backup went to KV");
  const text = new TextDecoder().decode(await readBackup(e, b.id, 0));
  assert.ok(text.includes("-- versions/v1\n"));

  // Whichever way they go: one by one, with their project, or with the account.
  db.exec("DELETE FROM versions WHERE id = 'v1'; DELETE FROM projects WHERE id = 'p'; DELETE FROM users WHERE id = 'a'");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM leftovers").get().n, 3);
  db.exec("UPDATE leftovers SET at = at - 29 * 86400");
  await sweep(e);
  assert.equal(count(), 3, "removed while a backup still needs them");
  db.exec(`BEGIN; ${text} COMMIT`);
  db.exec("DELETE FROM versions WHERE id = 'v3'; UPDATE leftovers SET at = at - 31 * 86400");
  await sweep(e);
  assert.equal(count(), 2);
  for (const v of versionsOf(db)) assert.equal(await openVersion(e, v), '{"a":123}');
  await exact("a");
});

test("a backup made before R2 was switched on still opens afterwards, and is deleted with the others", async () => {
  const db = open(), kv = storage(), e = Object.assign(globalThis.EPIXO_ENV, { MEDIA_KV: kv, DATA_KEY: "k".repeat(64) }); person("a");
  const old = await makeBackup(e, "");
  db.exec("UPDATE backups SET opened_at = 5");
  e.MEDIA = r2();
  await checkBackup(e);
  assert.ok(db.prepare("SELECT opened_at AS t FROM backups").get().t > 5);
  assert.match(new TextDecoder().decode(await readBackup(e, old.id, 0)), /INSERT OR IGNORE INTO "users"/);
  await dropBackup(e, old);
  assert.equal(kv.files.size, 0);
});

// What the triggers in 0015_fast_lists.sql keep must always equal what is really there.
function listsAreExact(db) {
  const q = sql => db.prepare(sql).all().map(r => ({ ...r }));
  assert.deepEqual(q("SELECT id, made_posts AS a, made_likes AS b, made_remixes AS c FROM users ORDER BY id"), q("SELECT u.id, COUNT(p.id) AS a, IFNULL(SUM(p.likes), 0) AS b, IFNULL(SUM(p.remixes), 0) AS c FROM users u LEFT JOIN posts p ON p.owner_id = u.id AND p.hidden = 0 GROUP BY u.id ORDER BY u.id"));
  assert.deepEqual(q("SELECT brand, n FROM brand_counts WHERE n != 0 ORDER BY brand"), q("SELECT brand, COUNT(*) AS n FROM posts WHERE hidden = 0 AND brand IS NOT NULL GROUP BY brand ORDER BY brand"));
  assert.deepEqual(q("SELECT rowid AS r FROM post_words ORDER BY rowid"), q("SELECT rowid AS r FROM posts ORDER BY rowid"));
  assert.deepEqual(q("SELECT rowid AS r FROM maker_words ORDER BY rowid"), q("SELECT rowid AS r FROM users WHERE made_posts > 0 OR hire_open = 1 ORDER BY rowid"));
}

test("lists, totals and search follow every change, and come back from a backup", async () => {
  const db = open(), posts = await import(new URL("posts.ts", LIB)), makers = await import(new URL("makers.ts", LIB)), { rankPosts } = await import(new URL("rank.ts", LIB));
  for (const id of ["ann", "bob", "cat"]) person(id);
  const t = Math.floor(Date.now() / 1000), put = db.prepare("INSERT INTO posts (id, owner_id, title, tags, board_label, brand, w, h, json, likes, hidden, created_at, updated_at) VALUES (?, ?, ?, ?, 'Round 1.28', ?, 1, 1, '{}', ?, ?, ?, ?)");
  put.run("one", "ann", "Solar clock", "solar,home", "Alpha", 3, 0, t - 90000, 1); put.run("two", "ann", "Garden", "home", "Alpha", 0, 0, t - 50, 1); put.run("three", "bob", "Uhr für Zuhause", "", "Beta", 9, 1, t - 7200, 1); put.run("four", "bob", "Radar", "sol", null, 1, 0, t - 7200, 1);
  const ids = async o => (await posts.listPosts(o)).map(p => p.id), names = async o => (await makers.listMakers(o)).map(m => m.handle), step = async sql => { db.exec(sql); listsAreExact(db); };
  listsAreExact(db);
  assert.deepEqual(await ids({ q: "olar" }), ["one"]);
  assert.deepEqual(await ids({ q: "ck" }), ["one"], "the last two letters of a title are not found");
  assert.deepEqual(await ids({ tag: "sol" }), ["four"], "a tag matched half of another one");
  assert.deepEqual([await ids({ q: "o" }), await ids({ q: "%" })].map(l => l.length), [0, 3]);
  await step("UPDATE posts SET hidden = 0 WHERE id = 'three'");
  assert.deepEqual([await ids({ q: "FÜR" }), await ids({ q: "für" })], [[], ["three"]]);
  await step("UPDATE posts SET title = 'Moon phases', likes = 20, brand = 'Beta' WHERE id = 'two'; UPDATE users SET handle = 'annette', skills = 'LVGL,Rust', hire_open = 1 WHERE id = 'ann'");
  assert.deepEqual([await ids({ q: "garden" }), await ids({ q: "phases" }), (await ids({ q: "nette" })).length, await ids({ sort: "top", limit: 2 })], [[], ["two"], 2, ["two", "three"]]);
  assert.deepEqual([await names({}), await names({ skill: "rust" }), await names({ skill: "rus" })], [["annette", "bob"], ["annette"], []]);
  await step("UPDATE posts SET owner_id = 'cat' WHERE id = 'four'");
  assert.deepEqual([await ids({ q: "cat" }), (await names({})).length], [["four"], 3]);

  // Featured first, then by rank. Going on from a place never repeats one.
  await rankPosts(globalThis.EPIXO_ENV);
  await step("UPDATE posts SET featured_at = unixepoch() WHERE id = 'one'");
  await rankPosts(globalThis.EPIXO_ENV);
  const whole = await posts.listPosts({}), rest = await ids({ after: posts.placeOf(whole[1], "trending") });
  assert.deepEqual([whole[0].id, ...rest], ["one", ...whole.slice(2).map(p => p.id)]);
  for (const bad of ["", "x", "1~2~3", "NaN~a", "1~'"]) assert.equal((await ids({ after: bad })).length, 4);

  const e = Object.assign(globalThis.EPIXO_ENV, { MEDIA_KV: storage(), DATA_KEY: "k".repeat(64) }), b = await makeBackup(e, ""), text = new TextDecoder().decode(await readBackup(e, b.id, 0));
  await step("DELETE FROM users WHERE id = 'ann'");
  assert.deepEqual(await ids({ q: "clock" }), []);
  const fresh = open();
  fresh.exec("BEGIN;" + text + "COMMIT;");
  listsAreExact(fresh);
  assert.deepEqual((await posts.listPosts({})).map(p => [p.id, p.score, p.hot]), whole.map(p => [p.id, p.score, p.hot]));
});

test("totals of a day share one row, and views reach their projects every hour", async () => {
  const db = open(), e = globalThis.EPIXO_ENV, { addTotals, addViews, VIEWS } = await import(new URL("totals.ts", LIB)), { rankPosts } = await import(new URL("rank.ts", LIB));
  const add = (day, n) => e.DB.batch([addTotals(e, day, new Map(Object.entries(n)))]), rows = () => db.prepare("SELECT day, n FROM totals ORDER BY day").all().map(r => [r.day, JSON.parse(r.n)]);
  await add("2026-01-01", { request: 2, visit: 1 }); await add("2026-01-01", { request: 3, "it's \"odd\"": 1 }); await add("2026-01-02", { request: 1 });
  assert.deepEqual(rows(), [["2026-01-01", { "it's \"odd\"": 1, request: 5, visit: 1 }], ["2026-01-02", { request: 1 }]]);
  person("a");
  const put = db.prepare("INSERT INTO posts (id, owner_id, title, board_label, w, h, json, views, created_at, updated_at) VALUES (?, 'a', ?, '', 1, 1, '{}', 5, ?, 1)"), t = Math.floor(Date.now() / 1000);
  for (let i = 0; i < 100; i++) put.run(`p${i}`, `P${i}`, t - i * 86400);
  await add(VIEWS, { p1: 2, gone: 4 }); await add(VIEWS, { p1: 1, p2: 1 });
  await addViews(e); await addViews(e);
  assert.deepEqual(db.prepare("SELECT id, views FROM posts WHERE views != 5 ORDER BY id").all().map(r => [r.id, r.views]), [["p1", 8], ["p2", 6]]);
  assert.equal(rows().length, 2, "views are added twice");

  // The ranking writes only what moved, and is never more than a tenth off.
  const changes = () => db.prepare("SELECT TOTAL_CHANGES() AS n").get().n, { RANK } = await import(new URL("rank.ts", LIB));
  await rankPosts(e);
  let wrote = 0;
  for (let h = 0; h < 24; h++) { db.exec("UPDATE posts SET created_at = created_at - 3600"); const was = changes(); await rankPosts(e); wrote += changes() - was; }
  assert.ok(wrote < 200, `${wrote} ranks written in a day for 100 projects`);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM posts WHERE ABS(${RANK} - hot) > hot * 0.11`).get().n, 0);
});

test("a save touches the list of team projects only when the project is in a team", () => {
  const db = open(), plan = sql => db.prepare("EXPLAIN QUERY PLAN " + sql).all().map(r => r.detail).join("; ");
  assert.match(db.prepare("SELECT sql FROM sqlite_master WHERE name = 'projects_team'").get().sql, /WHERE team_id IS NOT NULL/);
  assert.match(plan("SELECT s.id FROM team_members t JOIN projects s ON s.team_id = t.team_id WHERE t.user_id = 'a'"), /projects_team/);
  assert.match(plan("SELECT COUNT(*) FROM projects p WHERE p.team_id = 'a'"), /projects_team/);
});
