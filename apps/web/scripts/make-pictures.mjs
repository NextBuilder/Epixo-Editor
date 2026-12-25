// Draws the homepage's pictures from the templates with the real LVGL engine, large enough to stay sharp: node scripts/make-pictures.mjs
// Run it again after changing a template.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { renderScreen } = await import("../../mcp/render.mjs");
const E = createRequire(import.meta.url)("../../editor/core.js");
const out = path.join(root, "public", "home");
fs.mkdirSync(out, { recursive: true });

const PICTURES = [
  ["home", 1024, 600],
  ["charger", 800, 480],
  ["clock", 466, 466, true, "AMOLED"],
  ["thermostat", 466, 466, true],
  ["music", 480, 480],
  ["settings", 320, 480],
  ["weather", 480, 480],
  ["lock", 320, 480],
];

for (const [key, w, h, round = false, panel = "IPS"] of PICTURES) {
  const p = E.blank({ w, h, round, panel });
  const [screen] = E.addTemplate(p, key, w, h, round);
  const file = path.join(out, `${key}.webp`);
  const big = E.enlarge({ ...p, screens: [screen] }, key === "home" ? 1.5 : 2);
  await sharp(await renderScreen(big, big.screens[0])).webp({ lossless: true, effort: 6 }).toFile(file);
  console.log(path.basename(file), Math.round(fs.statSync(file).size / 1024) + " KB");
}
