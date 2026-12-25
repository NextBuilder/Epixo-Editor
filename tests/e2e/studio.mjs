// Drives the drawing and animation studio in a real browser: drawing, layers, frames, imports, exports and code.
// Usage: BASE=http://localhost:8787 node tests/e2e/studio.mjs   (needs Playwright and a local build)
import { createRequire } from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url), { chromium, devices } = require("playwright"), P = require("../../apps/editor/studio/pixels.js");
const BASE = process.env.BASE || "http://localhost:8787", browser = await chromium.launch(), failures = [];
const step = async (name, fn) => { const t = Date.now(); try { await fn(); console.log(`ok   ${name} (${Date.now() - t} ms)`); } catch (e) { failures.push(name); console.log(`FAIL ${name}\n     ${String(e.message).split("\n").slice(0, 3).join(" ")}`); } };
const same = (got, want, what) => { if (String(got) !== String(want)) throw new Error(`${what}: ${got}, not ${want}`); };
const yes = (v, what) => { if (!v) throw new Error(what); };

const square = i => P.paint(P.blankPx(40, 30), 40, 30, new Float32Array(1200).map((_, k) => (k % 40 >= i * 6 && k % 40 < i * 6 + 8 ? 1 : 0)), { color: "#FF3B30" });
const gif = { name: "square.gif", mimeType: "image/gif", buffer: Buffer.from(P.writeGIF([0, 1, 2, 3, 4].map(i => ({ px: square(i), ms: 80 })), 40, 30)) };

async function editor(options = {}, query = "") {
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true, ...options }), p = await c.newPage();
  await c.addInitScript(() => localStorage.setItem("epixo.welcomed", "1")); p.setDefaultTimeout(9000);
  p.on("pageerror", e => failures.push("page error: " + e.message)); p.on("console", m => { if (/Content Security Policy/.test(m.text())) failures.push(m.text()); });
  await p.goto(`${BASE}/editor${query}`); await p.waitForFunction(() => window.EpixoApp && window.EpixoApp.engineOn(), null, { timeout: 30000 }); await p.waitForTimeout(800); return p;
}
const last = p => p.evaluate(() => { const P = window.EpixoApp.project(), w = P.screens.find(s => s.id === P.cur).widgets.at(-1); return { type: w.type, w: w.w, frames: w.frames, loops: w.loops, layers: w.layers && w.layers.map(l => l.name), image: w.image && w.image.src.slice(0, 22) }; });
const begin = async p => { await p.evaluate(() => document.querySelector('[data-studio="draw"]').click()); await p.waitForSelector(".studio .st-l", { state: "attached" }); await p.waitForTimeout(300); };
const done = async p => { await p.click('[data-a="done"]'); await p.waitForSelector(".studio", { state: "detached", timeout: 20000 }); };
const size = p => p.textContent(".st-size"), frames = p => p.locator(".st-fr").count();
const at = (p, x, y) => p.evaluate(([x, y]) => { const c = document.querySelector(".st-view canvas").getBoundingClientRect(), [w, h] = document.querySelector(".st-size").textContent.split(" × ").map(Number), z = parseInt(document.querySelector(".st-zoom .zoomv").textContent) / 100; return [c.x + (c.width - w * z) / 2 + (x + 0.5) * z, c.y + (c.height - h * z) / 2 + (y + 0.5) * z]; }, [x, y]);
const drag = async (p, a, b) => { await p.mouse.move(...(await at(p, ...a))); await p.mouse.down(); await p.mouse.move(...(await at(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)), { steps: 3 }); await p.mouse.move(...(await at(p, ...b)), { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(60); };
const pixel = (p, x, y) => p.evaluate(([x, y]) => { const c = document.querySelector(".st-fr.on canvas"), k = c.width / +document.querySelector(".st-size").textContent.split(" ")[0]; return [...c.getContext("2d").getImageData(Math.floor((x + 0.5) * k), Math.floor((y + 0.5) * k), 1, 1).data].join(); }, [x, y]);
const colour = (p, hex) => p.click(`.st-sw [data-c="${hex}"]`);
const bring = async (p, files) => { await p.setInputFiles(".st-file", files); await p.waitForSelector(".st-import"); await p.waitForTimeout(500); await p.waitForFunction(() => !document.querySelector("#imGo").disabled, null, { timeout: 20000 }); await p.click("#imGo"); await p.waitForSelector(".st-import", { state: "detached", timeout: 40000 }); };
const take = async (p, button) => { const [d] = await Promise.all([p.waitForEvent("download"), p.click(button)]); return { name: d.suggestedFilename(), data: fs.readFileSync(await d.path()) }; };

await Promise.all([
  (async () => {
    const p = await editor();
    await step("draw, erase, undo and fill", async () => {
      await begin(p); await colour(p, "#FF3B30"); await p.keyboard.press("r"); await drag(p, [10, 10], [40, 40]); same(await pixel(p, 25, 25), "255,59,48,255", "rectangle");
      await p.keyboard.press("e"); for (let i = 0; i < 4; i++) await p.keyboard.press("]"); await drag(p, [15, 25], [35, 25]); same((await pixel(p, 25, 25)).split(",")[3], 0, "eraser");
      await p.keyboard.press("Control+z"); same(await pixel(p, 25, 25), "255,59,48,255", "undo");
      await p.keyboard.press("g"); await colour(p, "#34C759"); await p.mouse.click(...(await at(p, 20, 20))); await p.waitForTimeout(80); same(await pixel(p, 25, 25), "52,199,89,255", "fill");
    });
    await step("text and layers", async () => {
      await p.click('[data-l="add"]'); await p.keyboard.press("t"); await p.waitForSelector("#stText"); await p.fill("#stText", "Hi"); await p.waitForTimeout(400); await p.click("#stPlace"); await p.waitForTimeout(150);
      same(await p.locator(".st-l").count(), 2, "layers"); await p.locator(".st-l .nm").first().dblclick(); await p.keyboard.type("Words"); await p.keyboard.press("Enter"); await p.waitForTimeout(80); same(await p.locator(".st-l .nm").first().textContent(), "Words", "name");
    });
    await step("frames play", async () => { await p.click(".st-add"); await p.keyboard.press("b"); await drag(p, [10, 80], [80, 30]); await p.keyboard.press("d"); await p.waitForTimeout(100); same(await frames(p), 3, "frames"); await p.click(".st-go"); await p.waitForTimeout(250); same(await p.locator(".st-go").getAttribute("aria-label"), "Pause", "button"); await p.click(".st-go"); await p.selectOption("#stLoop", "2"); });
    await step("every picture export", async () => {
      const start = { png: "89504e47", gif: "47494638", sheet: "89504e47", zip: "504b0304", bmp: "424d" };
      for (const k of Object.keys(start)) { await p.click('[data-a="export"]'); await p.click(`.st-kinds [data-k="${k}"]`); const f = await take(p, "#exGo"); yes(f.data.toString("hex", 0, 4).startsWith(start[k]), k + " is not a " + k); await p.keyboard.press("Escape"); await p.waitForTimeout(260); }
    });
    await step("code for every library", async () => {
      await p.click('[data-a="code"]'); await p.waitForSelector(".st-code"); const n = await p.locator(".st-code [data-t]").count(); same(n, 15, "libraries");
      for (let i = 0; i < n; i++) { await p.locator(".st-code [data-t]").nth(i).click(); const f = await take(p, "#ccGo"); yes(f.data.length > 300, f.name + " is almost empty"); } await p.keyboard.press("Escape"); await p.waitForTimeout(260);
    });
    await step("saved as an animation, with its layers", async () => { await done(p); const w = await last(p); same([w.type, w.frames, w.loops, w.layers.length], "animation,3,2,2", "widget"); });
    await step("opens again, and imports a GIF", async () => { await p.click("[data-draw]"); await p.waitForSelector(".studio .st-l"); same([await frames(p), await p.locator(".st-l").count()], "3,2", "frames and layers"); await bring(p, gif); same(await frames(p), 5, "frames"); await done(p); same((await last(p)).frames, 5, "frames saved"); });
  })(),
  (async () => {
    const p = await editor();
    await step("a video becomes frames", async () => {
      const video = await p.evaluate(async () => { const c = document.createElement("canvas"), x = c.getContext("2d"), parts = []; c.width = 96; c.height = 64; const r = new MediaRecorder(c.captureStream(20), { mimeType: "video/webm" }); r.ondataavailable = e => parts.push(e.data); r.start(); for (let i = 0; i < 24; i++) { x.fillStyle = "#103050"; x.fillRect(0, 0, 96, 64); x.fillStyle = "#FFCC00"; x.fillRect(i * 3, 20, 20, 20); await new Promise(f => setTimeout(f, 50)); } r.stop(); await new Promise(f => (r.onstop = f)); return [...new Uint8Array(await new Blob(parts).arrayBuffer())]; });
      await begin(p); await bring(p, { name: "clip.webm", mimeType: "video/webm", buffer: Buffer.from(video) }); yes((await frames(p)) > 6, "only " + (await frames(p)) + " frames");
    });
    await step("a picture from code", async () => {
      await p.click('[data-a="import"]'); await p.click("text=Picture in code"); await p.waitForSelector("#cdT"); await p.fill("#cdT", "// 8x8\nconst unsigned char heart [] PROGMEM = {0x66,0xFF,0xFF,0xFF,0x7E,0x3C,0x18,0x00};"); await p.waitForTimeout(150); await p.click("#cdGo"); await p.waitForTimeout(300); same(await size(p), "8 × 8", "size"); await done(p); const w = await last(p); same([w.type, w.w, w.image], "image,8,data:image/png;base64,", "widget");
    });
    await step("closing without saving asks first", async () => { await p.click("[data-draw]"); await p.waitForSelector(".studio .st-l"); await p.keyboard.press("b"); await drag(p, [1, 1], [6, 6]); await p.keyboard.press("Escape"); await p.click("#kpN"); await p.waitForSelector(".studio", { state: "detached" }); });
  })(),
  (async () => {
    const p = await editor({ ...devices["iPhone 14"] });
    await step("works on a phone", async () => { await begin(p); await bring(p, gif); yes(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "wider than the phone"); await done(p); same((await last(p)).frames, 5, "frames"); });
  })(),
  (async () => {
    const p = await editor({}, "?template=home&board=waveshare-1-54inch-e-paper-b");
    await step("a whole screen as code for e-paper", async () => { await p.keyboard.press("Control+k"); await p.keyboard.type("Code for other"); await p.keyboard.press("Enter"); await p.waitForSelector(".st-code"); same(await p.inputValue("#ccI"), "bwr", "inks"); const f = await take(p, "#ccGo"); yes(/GxEPD_RED/.test(f.data) && /200 x 200/.test(f.data), "not e-paper code"); });
  })()
]);
await browser.close();
console.log(failures.length ? `\n${failures.length} failed: ${failures.join(", ")}` : "\nall passed");
process.exit(failures.length ? 1 : 0);
