// Builds the device fonts: one small LVGL font file per typeface and size, plus the table in core.js that describes them.
// Usage: node engine/build-fonts.mjs   (downloads the open source fonts from npm on the first run)
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), work = path.join(here, "build", "fonts");
const editor = path.resolve(here, "../apps/editor"), out = path.join(editor, "fonts"), corePath = path.join(editor, "core.js");
const E = createRequire(import.meta.url)(corePath);

// id: [name, Google Fonts family, weight, npm package, version, what it suits, style]
const FONTS = {
  montserrat_bold: ["Montserrat Bold", "Montserrat", 700, "montserrat", "5.3.1", "strong titles and numbers"],
  inter: ["Inter", "Inter", 500, "inter", "5.3.2", "clear interface text"],
  inter_bold: ["Inter Bold", "Inter", 700, "inter", "5.3.2", "clear titles and buttons"],
  poppins: ["Poppins", "Poppins", 500, "poppins", "5.3.1", "friendly and geometric"],
  manrope: ["Manrope", "Manrope", 600, "manrope", "5.3.2", "modern and calm"],
  outfit: ["Outfit", "Outfit", 500, "outfit", "5.3.1", "clean and stylish"],
  geist: ["Geist", "Geist", 600, "geist", "5.3.1", "sharp and precise"],
  urbanist: ["Urbanist", "Urbanist", 600, "urbanist", "5.3.1", "light and elegant"],
  sora: ["Sora", "Sora", 600, "sora", "5.3.1", "wide and confident"],
  jakarta: ["Plus Jakarta Sans", "Plus Jakarta Sans", 700, "plus-jakarta-sans", "5.3.1", "warm and modern"],
  nunito: ["Nunito", "Nunito", 700, "nunito", "5.3.1", "soft and rounded"],
  space_grotesk: ["Space Grotesk", "Space Grotesk", 500, "space-grotesk", "5.3.1", "technical with character"],
  barlow_condensed: ["Barlow Condensed", "Barlow Condensed", 500, "barlow-condensed", "5.3.1", "narrow, fits more text"],
  rajdhani: ["Rajdhani", "Rajdhani", 600, "rajdhani", "5.3.1", "narrow and squared, for dashboards"],
  exo_italic: ["Exo 2 Italic", "Exo 2", 600, "exo-2", "5.3.1", "slanted, for readings on gadgets", "italic"],
  oswald: ["Oswald", "Oswald", 500, "oswald", "5.3.1", "tall, bold headlines"],
  bebas_neue: ["Bebas Neue", "Bebas Neue", 400, "bebas-neue", "5.3.1", "capitals only, big numbers"],
  orbitron: ["Orbitron", "Orbitron", 600, "orbitron", "5.3.1", "futuristic and wide"],
  jetbrains_mono: ["JetBrains Mono", "JetBrains Mono", 500, "jetbrains-mono", "5.3.1", "every letter the same width, for data"],
  fraunces: ["Fraunces", "Fraunces", 600, "fraunces", "5.3.2", "warm serif for titles"],
  instrument_serif: ["Instrument Serif", "Instrument Serif", 400, "instrument-serif", "5.3.1", "elegant thin serif for large text"],
};

fs.mkdirSync(work, { recursive: true });
fs.writeFileSync(path.join(work, "package.json"), "{}");
const packages = [...new Set(Object.values(FONTS).map(f => `@fontsource/${f[3]}@${f[4]}`)), "lv_font_conv@1.5.3"];
execFileSync("npm", ["install", "--silent", "--ignore-scripts", "--prefix", work, ...packages], { stdio: "inherit" });

// Two gaps in the converter: it rounds letter widths to whole pixels when a font has no kerning, and it skips kerning
// stored in "extension" tables, which Montserrat Bold uses.
function patch(file, from, to) {
  const f = path.join(work, "node_modules/lv_font_conv", file), text = fs.readFileSync(f, "utf8");
  if (text.includes(to)) return;
  if (!text.includes(from)) throw new Error(`cannot patch ${file}`);
  fs.writeFileSync(f, text.replace(from, () => to));
}
patch("lib/font/font.js", "this.advanceWidthFormat = this.hasKerning() ? 1 : 0;", "this.advanceWidthFormat = 1;");
patch("node_modules/opentype.js/dist/opentype.js", "function parseLookup9() { return { error: 'GPOS Lookup 9 not supported' }; }",
  "function parseLookup9() { this.parseUShort(); var type = this.parseUShort(), at = this.parseULong(); return subtableParsers$1[type].call(new Parser(this.data, this.offset + at)); }");
patch("node_modules/opentype.js/dist/opentype.js", "return this.getLookupTables(script, language, 'kern', 2);",
  "return this.getLookupTables(script, language, 'kern', 2).concat(this.getLookupTables(script, language, 'kern', 9));");

if (!process.argv.includes("--big")) fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// Montserrat with LVGL's own symbols, larger than LVGL has it. Only pictures of small displays use these sizes.
const lvFonts = path.resolve(here, "../vendor/lvgl-v9.2.2/scripts/built_in_font");
await Promise.all(E.BIG.map(size => promisify(execFile)(process.execPath, [path.join(work, "node_modules/lv_font_conv/lv_font_conv.js"),
  "--font", path.join(lvFonts, "Montserrat-Medium.ttf"), "-r", "0x20-0x7E,0xB0,0x2022", "--font", path.join(lvFonts, "FontAwesome5-Solid+Brands+Regular.woff"), "-r", Object.values(E.SYMBOL_HEX).map(h => "0x" + h).join(","),
  "--size", size, "--bpp", 4, "--format", "bin", "--no-compress", "-o", path.join(out, `montserrat_${size}.bin`)])));
await Promise.all(E.LARGE.flatMap(id => E.HUGE.map(size => { const [, , weight, pkg, , , style = "normal"] = FONTS[id]; return promisify(execFile)(process.execPath, [path.join(work, "node_modules/lv_font_conv/lv_font_conv.js"), "--font", path.join(work, "node_modules/@fontsource", pkg, "files", `${pkg}-latin-${weight}-${style}.woff`),
  "--symbols", E.NUMBERS + "|()[]{}gjpqy$@", "--size", size, "--bpp", 4, "--format", "bin", "--no-compress", "-o", path.join(out, `${id}_${size}.bin`)]); })));
if (process.argv.includes("--big")) process.exit();

let free = os.cpus().length;
const waiting = [];
async function convert(source, id, size) {
  if (free > 0) free--; else await new Promise(go => waiting.push(go));
  const file = path.join(out, `${id}_${size}.bin`);
  await promisify(execFile)(process.execPath, [path.join(work, "node_modules/lv_font_conv/lv_font_conv.js"), "--font", source, "-r", "0x20-0x7E,0xB0,0x2022", "--size", size, "--bpp", 4, "--format", "bin", "--no-compress", "--no-prefilter", "-o", file]);
  if (waiting.length) waiting.shift()(); else free++;
  return E.readFont(fs.readFileSync(file));
}
const table = [], owners = new Set();
let licence = "";
for (const [id, [name, family, weight, pkg, , suits, style = "normal"]] of Object.entries(FONTS)) {
  const dir = path.join(work, "node_modules/@fontsource", pkg), text = fs.readFileSync(path.join(dir, "LICENSE"), "utf8");
  const owner = text.split("\n")[0].replace(/ \S+\.ttf: .*/, "").trim();
  // A changed font may not keep a reserved name, so such a font cannot be used here.
  if (/reserved font name/i.test(text.split("SIL OPEN FONT LICENSE Version")[0])) throw new Error(`${name} has a reserved font name`);
  owners.add(owner);
  licence = text.slice(text.indexOf("This Font Software is licensed"));
  const files = await Promise.all(E.sizesOf(id).map(size => convert(path.join(dir, "files", `${pkg}-latin-${weight}-${style}.woff`), id, size)));
  const heights = files.map(f => f.lineHeight), last = { ...files.at(-1), size: E.sizesOf(id).at(-1) }, widths = [];
  for (let c = 32; c < 127; c++) { const g = last.glyph(c); widths.push(g ? Math.round(g.adv * 1000 / 16 / last.size) : 0); }
  // What the compiled font takes in flash: its pixels, 8 bytes a letter, and the letter pairs.
  const sizes = files.map(f => Math.ceil((f.bitmap.length + f.glyphs.length * 8 + (f.kern ? f.kern.values.length + (f.kern.pairs || [...f.kern.left, ...f.kern.right]).length : 0) + 300) / 1024));
  table.push(`  ${id}: {n: ${JSON.stringify(name)}, d: ${JSON.stringify(suits)}, family: ${JSON.stringify(family)}, weight: ${weight}, ${style == "italic" ? "italic: true, " : ""}by: ${JSON.stringify(owner)},\n    lh: ${JSON.stringify(heights)}, kb: ${JSON.stringify(sizes)}, adv: ${JSON.stringify(widths)}},`);
  console.log(name);
}
fs.writeFileSync(path.join(out, "OFL.txt"), [...owners].join("\n") + "\n\n" + licence);
const core = fs.readFileSync(corePath, "utf8"), begin = "// Made by engine/build-fonts.mjs.\nconst FACES = {\n", end = "\n};\n", a = core.indexOf(begin);
if (a < 0) throw new Error("core.js has no FACES table");
fs.writeFileSync(corePath, core.slice(0, a) + begin + table.join("\n") + core.slice(core.indexOf(end, a)));
console.log(`${table.length} fonts, ${E.FONTS.length} sizes each, and ${E.SIZES.length} for the ones made for big readings`);
