// Fills an empty database with a made-up site, the same one every time. For tests/speed.mjs and tests/load.mjs.
export function fill(db, accounts, projects) {
  let seed = 7;
  const dice = n => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n); }, few = n => Math.floor(n * (dice(1000) / 1000) ** 6);
  const WORDS = "clock weather battery charger solar garden music player heart rate thermostat radar compass speed gauge kitchen timer printer aquarium calendar market crypto space rocket router server home energy meter dashboard retro neon minimal dark light".split(" ");
  const word = () => WORDS[dice(WORDS.length)], cities = ["Pune", "Delhi", "Berlin", "Tokyo", "Lima", "Oslo", "Austin", "Lyon"], skills = ["LVGL", "ESP32", "PCB design", "Firmware", "UI design", "Zephyr", "Rust", "3D printing"], types = ["Freelance", "Full time", "Part time"];
  // One in five has published something, and a few of them far more than the rest.
  const maker = () => `u${Math.floor(accounts * 0.2 * (dice(1e6) / 1e6) ** 3)}`;
  const day = 86400, now = Math.floor(Date.now() / 1000), body = JSON.stringify({ p: "x".repeat(28_000) });
  db.exec("PRAGMA journal_mode = OFF; PRAGMA synchronous = OFF; PRAGMA foreign_keys = ON; BEGIN");
  const user = db.prepare("INSERT INTO users (id, handle, name, headline, location, skills, hire_open, hire_types, verified, suspended_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  for (let i = 0; i < accounts; i++) user.run(`u${i}`, `${word()}${i}`, `${word()} ${i}`, dice(3) ? `Maker of ${word()} displays` : "", cities[dice(8)], [skills[dice(8)], skills[dice(8)]].filter((s, n, l) => l.indexOf(s) === n).join(","), dice(20) ? 0 : 1, types[dice(3)], dice(50) ? 0 : 1, dice(200) ? null : now, now - dice(700 * day));
  const post = db.prepare("INSERT INTO posts (id, owner_id, title, description, tags, board_id, board_label, brand, w, h, json, likes, remixes, views, comments, hidden, featured_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 320, 240, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  for (let i = 0; i < projects; i++) {
    const b = few(60), at = now - 60 - dice(700 * day);
    post.run(`post${i}`, maker(), `${word()} ${word()} ${dice(1000)}`, `A ${word()} screen with ${word()} and ${word()}, made for the ${word()} at home.`, [word(), word()].join(","), `board-${b}`, `Brand ${b} ${dice(9)}.${dice(9)}`, `Brand ${b}`, body, few(300), few(40), few(5000), few(30), dice(50) ? 0 : 1, dice(5000) ? null : at + 50, at, at);
  }
  // What people are still working on, most of them on a few projects.
  const draft = db.prepare("INSERT INTO projects (id, owner_id, name, w, h, screens, json, created_at, updated_at) VALUES (?, ?, ?, 320, 240, 1, ?, ?, ?)"), rough = body.slice(0, 9000) + '"}';
  for (let i = 0; i < projects; i++) draft.run(`draft${i}`, `u${dice(accounts)}`, `${word()} ${i}`, rough, now, now - dice(700 * day));
  const follow = db.prepare("INSERT OR IGNORE INTO follows (follower_id, followee_id, created_at) VALUES (?, ?, 1)"), save = db.prepare("INSERT OR IGNORE INTO saves (post_id, user_id, created_at) VALUES (?, ?, 1)");
  for (let i = 0; i < 60; i++) { follow.run("u1", maker()); save.run(`post${dice(projects)}`, "u1"); }
  db.exec("COMMIT");
  return { dice, few, now, day };
}
