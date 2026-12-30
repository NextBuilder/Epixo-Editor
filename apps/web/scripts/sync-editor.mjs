import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.resolve(root, "..", "editor");
const runtime = path.resolve(root, "..", "..", "runtime");
const out = path.join(root, "public", "editor");
const require = createRequire(import.meta.url);

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true, filter: f => path.basename(f) !== "README.md" });
fs.mkdirSync(path.join(out, "runtime"), { recursive: true });
for (const f of ["epixo_rt.c", "epixo_rt.h"]) fs.copyFileSync(path.join(runtime, f), path.join(out, "runtime", f));
fs.mkdirSync(path.join(out, "vendor"), { recursive: true });
fs.copyFileSync(require.resolve("jszip/dist/jszip.min.js"), path.join(out, "vendor", "jszip.min.js"));

let html = fs.readFileSync(path.join(src, "index.html"), "utf8");
// Zip files are only made on export, so that code comes last.
html = html.replace('<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>\n', "").replace('<script src="app.js"></script>', '<script src="app.js"></script>\n<script src="vendor/jszip.min.js"></script>');

// Fonts come from this site: nothing to wait for from other servers, and nobody else learns who visits.
const FONTS = [
  ["Geist", "100 900", "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"],
  ["Montserrat", 400, "@fontsource/montserrat/files/montserrat-latin-400-normal.woff2"],
  ["Montserrat", 500, "@fontsource/montserrat/files/montserrat-latin-500-normal.woff2"],
  ["JetBrains Mono", "100 800", "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2"],
];
// Everything the editor needs to start goes in a folder named after its content, so browsers can keep it for good.
const boot = {
  "core.js": fs.readFileSync(path.join(src, "core.js")),
  "engine.js": fs.readFileSync(path.join(src, "engine.js")),
  "hosted.js": fs.readFileSync(path.join(src, "hosted.js")),
  "app.js": fs.readFileSync(path.join(src, "app.js"), "utf8"),
  "jszip.min.js": fs.readFileSync(path.join(out, "vendor", "jszip.min.js")),
  "epixo-lvgl.wasm": fs.readFileSync(path.join(src, "epixo-lvgl.wasm")),
};
// The fonts for device screens, which the engine looks for next to itself.
for (const f of fs.readdirSync(path.join(src, "fonts"))) boot[`fonts/${f}`] = fs.readFileSync(path.join(src, "fonts", f));
// The icon library, which downloads when someone opens it.
for (const f of fs.readdirSync(path.join(src, "icons"))) boot[`icons/${f}`] = fs.readFileSync(path.join(src, "icons", f));
// The studio, which downloads when someone draws or imports a picture.
for (const f of fs.readdirSync(path.join(src, "studio"))) boot[`studio/${f}`] = fs.readFileSync(path.join(src, "studio", f));
for (const [, , file] of FONTS) boot[path.basename(file)] = fs.readFileSync(path.join(root, "node_modules", file));
const hash = createHash("sha256");
for (const [name, data] of Object.entries(boot)) hash.update(name).update(data);
const v = `v/${hash.digest("hex").slice(0, 12)}`;
boot["app.js"] = boot["app.js"].replaceAll("'epixo-lvgl.wasm'", `'${v}/epixo-lvgl.wasm'`).replace("'icons/'", `'${v}/icons/'`).replace("'studio/'", `'${v}/studio/'`);
for (const dir of ["fonts", "icons", "studio"]) fs.mkdirSync(path.join(out, v, dir), { recursive: true });
for (const [name, data] of Object.entries(boot)) fs.writeFileSync(path.join(out, v, name), data);
for (const name of [...Object.keys(boot), "live.js"]) fs.rmSync(path.join(out, name), { force: true });
for (const dir of ["vendor", "fonts", "icons", "studio"]) fs.rmSync(path.join(out, dir), { recursive: true });

const face = ([family, weight, file]) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url(${v}/${path.basename(file)}) format("woff2")}`;
// A phone has little to download with, so there the engine waits for the editor itself.
html = html.replace(/<link rel="(preconnect|stylesheet)" href="https:\/\/fonts[^>]*>\n/g, "").replace("<style>", `<link rel="preload" href="${v}/epixo-lvgl.wasm" as="fetch" media="(min-width: 901px)" crossorigin>\n<style>${FONTS.map(face).join("")}`);
html = html.replace('<script src="app.js"></script>', '<script src="hosted.js"></script>\n<script src="app.js"></script>');
html = html.replace("vendor/jszip.min.js", "jszip.min.js").replace(/<script src="([\w.]+)"><\/script>/g, (_, f) => `<script src="${v}/${f}" defer></script>`).replace('<script src="v/', '<script src="/errors.js" defer></script>\n<script src="v/');
const head = '<!doctype html><html lang="en"><head><base href="/editor/"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" type="image/png" href="/brand/epixo-icon-192.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">';
const styleEnd = html.indexOf("</style>") + "</style>".length;
html = head + html.slice(0, styleEnd) + "</head><body>" + html.slice(styleEnd) + "</body></html>";
fs.writeFileSync(path.join(out, "index.html"), html);

const core = require(path.join(src, "core.js"));
const data = {
  boards: core.BOARDS.map(b => ({ id: b.id, brand: b.brand, name: b.name, size: b.size, w: b.w, h: b.h, round: b.round, panel: b.panel, chip: b.chip, touch: b.touch, lcd: b.lcd, tp: b.tp, pack: b.pack, bus: core.BUSES[b.bus] ?? "", pins: core.boardPins(b), verified: b.verified, ready: b.ready, group: core.groupOf(b), kinds: core.kindsOf(b), bare: b.bare, madeOf: core.madeOf(b), worksWith: b.bare ? core.worksWith(b) : "", look: b.look, tint: core.tintOf(b), colours: b.colours, full: b.full, src: b.src, manufacturer: b.manufacturer ? { name: b.manufacturer[0], src: b.manufacturer[1] } : null })),
  kinds: core.KINDS.map(k => ({ id: k.id, name: k.name })),
  templates: Object.entries(core.TPL).map(([key, t]) => ({ key, name: t.n, desc: t.d })),
  widgets: Object.entries(core.TYPES).map(([key, t]) => ({ key, name: t.n, lv: t.lv })),
};
fs.mkdirSync(path.join(root, "src", "data"), { recursive: true });
// The AI tools run on the server too, for the MCP endpoint, so they share the editor's own core.
fs.copyFileSync(path.join(src, "core.js"), path.join(root, "src", "data", "epixo-core.cjs"));
fs.writeFileSync(path.join(root, "src", "data", "core.json"), JSON.stringify(data));
fs.writeFileSync(path.join(root, "src", "data", "newest-migration.json"), JSON.stringify({ name: fs.readdirSync(path.join(root, "migrations")).filter(f => f.endsWith(".sql")).sort().at(-1) }));
fs.writeFileSync(path.join(root, "src", "data", "editor.json"), JSON.stringify({ base: `/editor/${v}/` }));
console.log(`editor synced, ${data.boards.length} boards, ${data.templates.length} templates`);

// The library, ready to install from a zip file. Its own tests stay here.
const JSZip = require("jszip"), library = path.resolve(root, "..", "..", "libraries", "Epixo"), zip = new JSZip(), day = new Date("2026-01-01T00:00:00Z");
const skip = ["extras/tests", "extras/tools/build-assets.js", "extras/tools/faces.json", "extras/tools/faces.py"];
for (const f of fs.readdirSync(library, { recursive: true, withFileTypes: true })) {
  const full = path.join(f.parentPath, f.name), name = path.relative(library, full).split(path.sep).join("/");
  if (f.isFile() && !skip.some(s => name === s || name.startsWith(s + "/"))) zip.file(`Epixo/${name}`, fs.readFileSync(full), { date: day, createFolders: false });
}
const packed = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 9 } });
fs.rmSync(path.join(root, "public", "library"), { recursive: true, force: true });
fs.mkdirSync(path.join(root, "public", "library"), { recursive: true });
// Its example sketches, compiled for the library page by engine/library/build.sh.
const demos = fs.readFileSync(path.resolve(root, "..", "..", "engine", "library", "library.wasm")), demosName = `demos-${createHash("sha256").update(demos).digest("hex").slice(0, 12)}.wasm`;
fs.writeFileSync(path.join(root, "public", "library", demosName), demos);
fs.writeFileSync(path.join(root, "src", "data", "library.json"), JSON.stringify({ demos: `/library/${demosName}`, version: /^version=(.+)$/m.exec(fs.readFileSync(path.join(library, "library.properties"), "utf8"))[1].trim(), size: `${(packed.length / 1e6).toFixed(1)} MB` }));
fs.writeFileSync(path.join(root, "public", "library", "Epixo.zip"), packed);
console.log(`library zipped, ${(packed.length / 1e6).toFixed(1)} MB`);
