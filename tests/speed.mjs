// Measures the public lists on a full-size database: 100,000 accounts and 50,000 published projects, or as many as given.
// Compares every answer with the plain question it replaced, and fails when one differs, is too slow or reads a whole table.
// Needs about 2 GB of free disk. Usage: node tests/speed.mjs [accounts] [projects]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { fill } from "./made-up-site.mjs";

// How much a question reads from the file, with nothing kept in memory. A design is large, so a list that reads past the designs
// of everything it looks at is fast here, where the whole file is in memory, and slow on the real thing.
const disk = () => Number(/^rchar: (\d+)/m.exec(fs.readFileSync("/proc/self/io", "utf8"))?.[1]);
const LIB = new URL("../apps/web/src/lib/", import.meta.url);
registerHooks({ resolve: (name, from, next) =>
  name === "./server" && from.parentURL?.startsWith(LIB.href) ? { url: "data:text/javascript,const d=globalThis.EPIXO_ASK;export const all=d.all,first=d.first,badgeSql=async()=>\"CASE WHEN u.verified = 1 THEN 'verified' END AS badge\"", shortCircuit: true }
    : next(/^\.\/[a-z-]+$/.test(name) && from.parentURL?.startsWith(LIB.href) ? name + ".ts" : name, from) });

const accounts = Number(process.argv[2] ?? 100_000), projects = Number(process.argv[3] ?? 50_000), full = projects >= 50_000;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "epixo-speed-")), problems = [];
try {
  const db = new DatabaseSync(path.join(dir, "db")), folder = new URL("../apps/web/migrations/", import.meta.url);
  for (const f of fs.readdirSync(folder).filter(f => f.endsWith(".sql")).sort()) db.exec(fs.readFileSync(new URL(f, folder), "utf8"));
  let asked = null;
  const plans = new Map();
  const all = async (sql, ...a) => {
    if (asked && !plans.has(sql)) plans.set(sql, db.prepare("EXPLAIN QUERY PLAN " + sql).all(...a).map(r => r.detail));
    return db.prepare(sql).all(...a);
  };
  // Another way of asking can take its place for a moment.
  let source = all;
  const ask = (sql, ...a) => source(sql, ...a);
  globalThis.EPIXO_ASK = { all: ask, first: async (sql, ...a) => (await ask(sql, ...a))[0] ?? null };
  const { listPosts, placeOf, postBrands } = await import(new URL("posts.ts", LIB)), { getMaker, listMakers, makerCovers } = await import(new URL("makers.ts", LIB)), { RANK, rankPosts } = await import(new URL("rank.ts", LIB));

  const { few, now, day } = fill(db, accounts, projects);
  const size = fs.statSync(path.join(dir, "db")).size, words = db.prepare("SELECT SUM(LENGTH(block)) AS n FROM post_words_data").get().n;
  const env = { DB: { prepare: sql => { const s = db.prepare(sql); let args = []; const q = { bind: (...a) => (args = a, q), run: async () => s.run(...args), first: async () => s.get(...args) ?? null }; return q; } } };
  // Every project still has the rank of a new one, as after a rush of publishing.
  let t = performance.now();
  for (const o of [{}, { q: "clock" }, { brand: "Brand 3" }]) await listPosts(o);
  if (performance.now() - t > 60) problems.push(`Lists of projects with equal ranks: ${(performance.now() - t).toFixed(0)} ms for three, and 60 ms is the most they may take`);
  t = performance.now();
  await rankPosts(env);
  const firstRank = performance.now() - t;
  t = performance.now();
  const before = db.prepare("SELECT TOTAL_CHANGES() AS n").get().n;
  await rankPosts(env);
  console.log(`${accounts} accounts, ${projects} projects, ${(size / 1e9).toFixed(2)} GB of which ${(words / 1e6).toFixed(0)} MB is the search list. Ranking: ${firstRank.toFixed(0)} ms at first, ${(performance.now() - t).toFixed(0)} ms and ${db.prepare("SELECT TOTAL_CHANGES() AS n").get().n - before} changes the next time.\n`);

  // Ranks may be a tenth off (tests/unit/account.test.mjs). Here they are made exact, so that lists can be compared one by one.
  const ranked = Math.floor(Date.now() / 1000);
  db.exec(`UPDATE posts SET hot = ${RANK} WHERE hot != ${RANK}`);

  // The questions as they were before, for comparing. Ties are settled the same way as now.
  const old = o => {
    const w = ["p.hidden = 0 AND u.suspended_at IS NULL"], a = [];
    if (o.brand) w.push("p.brand = ?"), a.push(o.brand);
    if (o.board) w.push("p.board_id = ?"), a.push(o.board);
    if (o.following) w.push("p.owner_id IN (SELECT followee_id FROM follows WHERE follower_id = ?)"), a.push(o.following);
    if (o.saved) w.push("p.id IN (SELECT post_id FROM saves WHERE user_id = ?)"), a.push(o.saved);
    if (o.tag) w.push("(',' || p.tags || ',') LIKE ?"), a.push(`%,${o.tag},%`);
    if (o.q) w.push("(p.title LIKE ?1 OR p.description LIKE ?1 OR p.tags LIKE ?1 OR p.board_label LIKE ?1 OR u.handle LIKE ?1)".replaceAll("?1", "?")), a.push(...Array(5).fill(`%${o.q}%`));
    const age = `((${ranked} - p.created_at) / 3600.0 + 2)`;
    const by = o.sort === "new" ? "p.created_at DESC" : o.sort === "top" ? "(p.likes * 3 + p.remixes * 5) DESC, p.created_at DESC" : `p.featured_at IS NULL, p.featured_at DESC, ((p.likes * 3 + p.remixes * 5 + p.comments * 2 + p.views * 0.05 + 1) / (${age} * ${age})) DESC`;
    return db.prepare(`SELECT p.id FROM posts p JOIN users u ON u.id = p.owner_id WHERE ${w.join(" AND ")} ORDER BY ${by}, p.id DESC LIMIT ?`).all(...a, o.limit ?? 24).map(r => r.id);
  };
  const oldMakers = o => {
    const w = ["u.suspended_at IS NULL", "(EXISTS (SELECT 1 FROM posts p WHERE p.owner_id = u.id AND p.hidden = 0) OR u.hire_open = 1)"], a = [];
    if (o.hireOnly) w.push("u.hire_open = 1");
    if (o.skill) w.push("(',' || LOWER(u.skills) || ',') LIKE ?"), a.push(`%,${o.skill.toLowerCase()},%`);
    if (o.type) w.push("(',' || u.hire_types || ',') LIKE ?"), a.push(`%,${o.type},%`);
    if (o.q) w.push("(u.name LIKE ? OR u.handle LIKE ? OR u.headline LIKE ? OR u.skills LIKE ? OR u.location LIKE ?)"), a.push(...Array(5).fill(`%${o.q}%`));
    return db.prepare(`SELECT u.hire_open AS h, (SELECT COALESCE(SUM(likes), 0) FROM posts p WHERE p.owner_id = u.id AND p.hidden = 0) AS likes, (SELECT COUNT(*) FROM posts p WHERE p.owner_id = u.id AND p.hidden = 0) AS posts FROM users u WHERE ${w.join(" AND ")} ORDER BY h DESC, likes DESC, posts DESC LIMIT 48`).all(...a).map(r => `${r.h} ${r.likes} ${r.posts}`);
  };

  const median = l => l.sort((a, b) => a - b)[l.length >> 1];
  const MOST_READ = 8;
  async function measure(name, most, ask, was, mostRead = MOST_READ) {
    asked = name;
    const times = [];
    let got;
    for (let i = 0; i < 15; i++) { const t = performance.now(); got = await ask(); times.push(performance.now() - t); }
    asked = null;
    let read = 0;
    if (process.platform === "linux") {
      const fresh = new DatabaseSync(path.join(dir, "db"), { readOnly: true });
      source = async (sql, ...a) => fresh.prepare(sql).all(...a);
      fresh.exec("PRAGMA mmap_size = 0; PRAGMA cache_size = -8000");
      const at = disk(); await ask(); read = (disk() - at) / 1e6;
      source = all;
      fresh.close();
      if (full && read > mostRead) problems.push(`${name}: reads ${read.toFixed(1)} MB, and ${mostRead} MB is the most it may read`);
    }
    const t = performance.now(), want = was?.(), then = performance.now() - t, ms = median(times);
    if (want && JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${name}: the answer changed\n  now ${JSON.stringify(got).slice(0, 300)}\n  was ${JSON.stringify(want).slice(0, 300)}`);
    if (full && ms > most) problems.push(`${name}: ${ms.toFixed(1)} ms, and ${most} ms is the most it may take`);
    console.log(`${name.padEnd(34)} ${ms.toFixed(1).padStart(6)} ms, ${read.toFixed(1).padStart(5)} MB ${was ? `was ${then.toFixed(0).padStart(4)} ms, ${got.length} the same` : ""}`);
  }
  const posts = (name, o, most = 10, mostRead) => measure(name, most, async () => (await listPosts(o)).map(p => p.id), () => old(o), mostRead);
  const makers = (name, o, most = 10) => measure(name, most, async () => (await listMakers(o)).map(m => `${+m.hire_open} ${m.likes} ${m.posts}`), () => oldMakers(o));

  await posts("Trending", {});
  await posts("Trending, the first 120", { limit: 120 });
  await posts("Top", { sort: "top" });
  await posts("New", { sort: "new" });
  for (const sort of ["trending", "top", "new"]) { await posts(`A large brand, ${sort}`, { brand: "Brand 0", sort }); await posts(`A small brand, ${sort}`, { brand: "Brand 58", sort }); }
  await posts("Projects for one display", { board: "board-3", sort: "top", limit: 6 });
  for (const q of ["clock", "rock", "CLOCK", "weather clock 12", "cl", "7", "77", "zq", "nothing like this", "Brand 57", "made for the", "clock4", "a \"b", "k,m"]) if (q.length > 1) await posts(`Search for ${q}`, { q }, 20);
  await posts("Search for clock, top", { q: "clock", sort: "top" }, 20);
  await posts("Search for 123 in a brand, new", { q: "123", brand: "Brand 1", sort: "new" }, 20);
  await posts("A tag", { tag: "solar" }, 20);
  await posts("A tag nobody uses", { tag: "sola" }, 20);
  await posts("A tag and a search", { tag: "solar", q: "99" }, 20);
  await posts("Following", { following: "u1", sort: "new" }, 20);
  await posts("Following, with a search", { following: "u1", sort: "new", q: "clock" }, 40, 25);
  await posts("Saved", { saved: "u1", sort: "new", limit: 60 }, 20);
  await measure("Brands", 5, async () => (await postBrands()).map(b => b.brand), () => db.prepare("SELECT brand FROM posts WHERE hidden = 0 AND brand IS NOT NULL GROUP BY brand ORDER BY COUNT(*) DESC, brand").all().map(b => b.brand));
  await makers("Makers", {});
  await makers("Makers open to work", { hireOnly: true });
  await makers("Makers by kind of work", { hireOnly: true, type: "Part time" });
  await makers("Makers with a skill", { skill: "Zephyr" });
  await makers("Makers with a skill nobody has", { skill: "Zeph" });
  for (const q of ["clock", "Pune", "3D", "er 77", "zq"]) await makers(`Search makers for ${q}`, { q }, 20);
  const listed = (await listMakers({})).map(m => m.id);
  await measure("Pictures for the makers page", 10, async () => Object.values(await makerCovers(listed)).map(l => l.length));
  const busy = db.prepare("SELECT id FROM users WHERE suspended_at IS NULL ORDER BY made_posts DESC LIMIT 1").get().id;
  await measure("The busiest maker's projects", 10, async () => (await listPosts({ owner: busy, sort: "new", limit: 120 })).length);
  const best = db.prepare("SELECT handle FROM users WHERE suspended_at IS NULL ORDER BY made_posts DESC LIMIT 1").get().handle;
  await measure("The busiest maker's profile", 10, async () => [(await getMaker(best)).posts]);

  // Every project once and in order, however far someone goes.
  for (const sort of ["trending", "top", "new"]) for (const more of [{}, { q: "clock" }, { brand: "Brand 2" }]) {
    const seen = [], want = old({ sort, ...more, limit: 600 });
    let after, slowest = 0;
    while (seen.length < want.length) { const t = performance.now(), page = await listPosts({ sort, ...more, limit: 24, after }); slowest = Math.max(slowest, performance.now() - t); if (!page.length) break; seen.push(...page.map(p => p.id)); after = placeOf(page.at(-1), sort); }
    if (sort === "trending" ? new Set(seen).size !== seen.length : JSON.stringify(seen.slice(0, want.length)) !== JSON.stringify(want)) problems.push(`Going down ${sort} ${JSON.stringify(more)} repeats or misses something`);
    if (full && slowest > 40) problems.push(`Going down ${sort} ${JSON.stringify(more)} takes up to ${slowest.toFixed(0)} ms`);
  }
  for (const [sql, plan] of plans) for (const line of plan) if (/^SCAN (p|u|posts|users)\b(?!.*\busers_makers\b)/.test(line)) problems.push(`Reads a whole table (${line}): ${sql.replace(/\s+/g, " ").slice(0, 400)}`);
} finally { fs.rmSync(dir, { recursive: true }); }
console.log(problems.length ? `\n${problems.length} problems:\n${problems.join("\n")}` : "\nEvery answer is the same as before, fast enough, and none reads a whole table.");
process.exitCode = problems.length ? 1 : 0;
