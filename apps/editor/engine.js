(function (root) {
'use strict';

const L5 = new Uint8Array(32), L6 = new Uint8Array(64);
for (let i = 0; i < 32; i++) L5[i] = (i * 255 / 31 + .5) | 0;
for (let i = 0; i < 64; i++) L6[i] = (i * 255 / 63 + .5) | 0;

let modPromise = null;
function compile(url) {
  if (typeof url !== 'string') return WebAssembly.compile(url);
  if (!modPromise) {
    modPromise = fetch(url).then(r => {
      if (!r.ok) throw new Error('engine download failed (' + r.status + ')');
      // Compiling while it downloads needs the right content type, which a plain file server may not send.
      return /application\/wasm/.test(r.headers.get('content-type')) ? WebAssembly.compileStreaming(r) : r.arrayBuffer().then(b => WebAssembly.compile(b));
    });
  }
  return modPromise;
}

// Font files, shared by every engine on the page: name_size to its bytes, or to a promise while it downloads.
const fontFiles = new Map();
function fontFile(source, key) {
  if (key.startsWith('own_')) return ownFont(key) || Promise.resolve(null);
  let f = fontFiles.get(key);
  if (!f) {
    f = source(key);
    if (f.then) f = f.then(b => { fontFiles.set(key, b); return b; }, () => { fontFiles.delete(key); return null; });
    fontFiles.set(key, f);
  }
  return f;
}
// A maker's own fonts come from the open project, not from a download.
const ownFont = key => { const i = key.lastIndexOf('_'); return globalThis.EpixoCore ? globalThis.EpixoCore.ownFile(key.slice(0, i), +key.slice(i + 1)) : null; };
const beside = url => String(url).replace(/[^/]*$/, '') + 'fonts/';
const download = base => key => fetch(base + key + '.bin').then(r => { if (!r.ok) throw new Error(key); return r.arrayBuffer(); }).then(b => new Uint8Array(b));
// The fonts a script asks for, besides the built-in Montserrat.
const fontsIn = script => [...new Set([...script.matchAll(/^P\tfont\t(\d+)\nP\tface\t(\w+)$/gm)].map(m => m[2] + '_' + m[1]))];

class Engine {
  // The bytes of a font file, or null when it cannot be downloaded.
  static font(url, key) { return Promise.resolve(fontFile(download(beside(url)), key)).catch(() => null); }
  // fontSource gives the bytes of a font file, or a promise of them. By default they sit in fonts/ next to the engine.
  static async create(url, w, h, fontSource) {
    const mod = await compile(url);
    const inst = await WebAssembly.instantiate(mod, {});
    const e = new Engine(inst.exports);
    e.fontSource = fontSource || download(beside(url));
    e.init(w, h);
    return e;
  }
  constructor(x) {
    this.x = x;
    x._initialize();
    this.enc = new TextEncoder();
    this.w = 0; this.h = 0;
  }
  init(w, h) {
    if (!this.x.ep_init(w, h)) throw new Error('engine could not allocate a ' + w + '×' + h + ' screen');
    this.w = w; this.h = h;
    this.fbPtr = this.x.ep_fb();
    this.img = null;
    this.synced = new Map();
    this.fonts = new Map();
  }
  str(s) {
    const b = this.enc.encode(s + '\0');
    const p = this.x.ep_alloc(b.length);
    new Uint8Array(this.x.memory.buffer, p, b.length).set(b);
    return p;
  }
  // Loads the fonts that are already here and returns the ones still to come.
  useFonts(keys) {
    return keys.filter(key => {
      if (this.fonts.has(key)) return false;
      const file = fontFile(this.fontSource, key);
      if (file.then) return true;
      const i = key.lastIndexOf('_'), face = this.str(key.slice(0, i)), p = this.x.ep_alloc(file.length);
      new Uint8Array(this.x.memory.buffer, p, file.length).set(file);
      if (this.x.ep_font_load(face, +key.slice(i + 1), p, file.length)) this.fonts.set(key, file);
      this.x.ep_free(p); this.x.ep_free(face);
      return false;
    });
  }
  // Waits until every font in a script is here, for pictures that must be right the first time.
  ready(script) { return Promise.all(fontsIn(script).map(key => fontFile(this.fontSource, key))); }
  // Text shows in Montserrat until its font arrives. onfonts then tells the page to draw again.
  exec(script) {
    if (!script) return;
    // Two projects can hold different letters under one font name. The engine starts again to change them.
    if (fontsIn(script).some(key => key.startsWith('own_') && this.fonts.has(key) && ownFont(key) && ownFont(key) != this.fonts.get(key))) { this.init(this.w, this.h); if (this.onfonts) setTimeout(this.onfonts); }
    const late = this.useFonts(fontsIn(script));
    if (late.length) Promise.all(late.map(key => fontFile(this.fontSource, key))).then(got => { if (this.onfonts && got.some(Boolean)) this.onfonts(); });
    const p = this.str(script);
    this.x.ep_exec(p);
    this.x.ep_free(p);
  }
  // Null when the font is not loaded, so the caller can estimate.
  measure(font, text, face) {
    if (face && !this.fonts.has(face + '_' + font)) return null;
    const p = this.str(String(text)), f = face ? this.str(face) : 0;
    const w = this.x.ep_text_width(font, p, f);
    this.x.ep_free(p); if (f) this.x.ep_free(f);
    return w;
  }
  pointer(x, y, down) { this.x.ep_pointer(x | 0, y | 0, down ? 1 : 0); }
  tick(ms) { return this.x.ep_tick(Math.max(0, Math.min(1000, ms | 0))); }
  refresh() { this.x.ep_refresh(); }
  active() { return this.x.ep_active(); }
  value(id) { return this.x.ep_value(id); }
  paint(ctx) {
    const w = this.w, h = this.h;
    if (!this.img || this.img.width !== w || this.img.height !== h) this.img = ctx.createImageData(w, h);
    const src = new Uint16Array(this.x.memory.buffer, this.fbPtr, w * h);
    const dst = new Uint32Array(this.img.data.buffer);
    for (let i = 0, n = w * h; i < n; i++) {
      const c = src[i];
      dst[i] = 0xFF000000 | (L5[c & 31] << 16) | (L6[(c >> 5) & 63] << 8) | L5[c >> 11];
    }
    ctx.putImageData(this.img, 0, 0);
  }
  renderTo(ctx, settleMs) {
    for (let t = 0; t < (settleMs || 400); t += 50) this.tick(50);
    this.refresh();
    this.paint(ctx);
  }
}

Engine.fontsIn = fontsIn;
root.EpixoEngine = Engine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
