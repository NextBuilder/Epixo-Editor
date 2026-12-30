// Uploaded pictures: real ones pass, and small files made to unpack into huge ones, or damaged, do not.
import test from "node:test";
import assert from "node:assert/strict";
import { MAX_SIDE, readPicture } from "../../apps/web/src/lib/pictures.ts";

// Each is 24 × 16 pixels.
const GOOD = {
  "PNG": "iVBORw0KGgoAAAANSUhEUgAAABgAAAAQCAIAAACDRijCAAAAIElEQVR4nGNkYIjiYmCgHLEw8DNQBYwaNGrQqEEj1SAAI7ICX8ntX70AAAAASUVORK5CYII=",
  "JPEG": "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAQABgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDAjtParUdp7Vpx2ntVmO09qmeIMcPijNjtPaityO09qK5niNT2qeK0P//Z",
  "progressive JPEG": "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wgARCAAQABgDASIAAhEBAxEB/8QAFwAAAwEAAAAAAAAAAAAAAAAAAAMEBf/EABcBAAMBAAAAAAAAAAAAAAAAAAECAwT/2gAMAwEAAhADEAAAAc9tTAkxcS2//8QAFhAAAwAAAAAAAAAAAAAAAAAAAAEC/9oACAEBAAEFAlIpFIpFIpP/xAAWEQEBAQAAAAAAAAAAAAAAAAADAAL/2gAIAQMBAT8BNbK3/8QAFxEBAAMAAAAAAAAAAAAAAAAAAAEDE//aAAgBAgEBPwGbGj//xAAUEAEAAAAAAAAAAAAAAAAAAAAg/9oACAEBAAY/Al//xAAUEAEAAAAAAAAAAAAAAAAAAAAg/9oACAEBAAE/IUqr/9oADAMBAAIAAwAAABDT7//EABURAQEAAAAAAAAAAAAAAAAAAAAh/9oACAEDAQE/EBB//8QAFhEBAQEAAAAAAAAAAAAAAAAAAAEh/9oACAECAQE/EFdP/8QAFRABAQAAAAAAAAAAAAAAAAAAAGH/2gAIAQEAAT8Qiiiiii//2Q==",
  "WebP": "UklGRmIAAABXRUJQVlA4IFYAAACQAwCdASoYABAAPu1orU2ppqSiMAgBMB2JbACdMoR3ACm74GyIAP7u2WKKkAXck06LhuJyMvt2isQxvm+SvSrbzkdGxUq6qzFCEPJjaGaPcoyu/ZQAAA==",
  "lossless WebP": "UklGRi4AAABXRUJQVlA4TCIAAAAvF8ADALkyRPQ/dhHR/wCRtk0d3L/jwcNRGK2YAKoeqP8E",
  "WebP with alpha": "UklGRoYAAABXRUJQVlA4WAoAAAAQAAAAFwAADwAAQUxQSAoAAAABB1C8iAhERP8DVlA4IFYAAACQAwCdASoYABAAPu1orU2ppqSiMAgBMB2JbACdMoR3ACm74GyIAP7u2WKKkAXck06LhuJyMvt2isQxvm+SvSrbzkdGxUq6qzFCEPJjaGaPcoyu/ZQAAA==",
  "moving WebP": "UklGRvAAAABXRUJQVlA4WAoAAAACAAAAFwAADwAAQU5JTQYAAAAAAAAAAABBTk1GggAAAAAAAAAAABcAAA8AAFAAAAJWUDggagAAANADAJ0BKhgAEAAuTTabTaEkJCQEAExLYATplCOBvQAHFHv/NW68gAD+/ndbh3jgXjMh3PnEBVHT4L8wx7AsvLT95tuVevkE+cLU+fi7ukW3hfKAdrS/xjJ8KK30tYK7axnorZ/S8LeegABBTk1GOgAAAAAAAAAAABcAAA8AAFAAAABWUDggIgAAAPQBAJ0BKhgAEAAuTTabTYAABMS0gAB7KAD+/MvF/5JQAAA=",
};
const bytes = name => Uint8Array.from(Buffer.from(GOOD[name], "base64")), read = b => readPicture(b.slice().buffer);
const find = (b, text, from = 0) => Buffer.from(b).indexOf(text, from, "latin1");
const change = (name, how) => { const b = bytes(name), v = new DataView(b.buffer); how(b, v); return b; };

test("real pictures are measured", () => {
  for (const name in GOOD) assert.deepEqual(read(bytes(name)), { type: /PNG/.test(name) ? "png" : /JPEG/.test(name) ? "jpg" : "webp", w: 24, h: 16 }, name);
});

test("a picture may be 4096 on each side and not one more", () => {
  const png = (w, h) => change("PNG", (b, v) => { v.setUint32(16, w); v.setUint32(20, h); });
  assert.equal(MAX_SIDE, 4096);
  assert.deepEqual(read(png(4096, 4096)), { type: "png", w: 4096, h: 4096 });
  for (const [w, h] of [[4097, 1], [1, 4097], [60000, 60000], [0xffffffff, 1], [0, 5], [5, 0]]) assert.equal(read(png(w, h)), null, `${w} × ${h}`);
});

test("a huge size is noticed wherever the file says it", () => {
  const sof = b => { for (let i = 2; ; i += 2 + (b[i + 2] << 8 | b[i + 3])) if ([0xc0, 0xc1, 0xc2].includes(b[i + 1])) return i; };
  for (const name of ["JPEG", "progressive JPEG"]) {
    assert.equal(read(change(name, (b, v) => v.setUint16(sof(b) + 5, 65500))), null, `${name} height`);
    assert.equal(read(change(name, (b, v) => v.setUint16(sof(b) + 7, 65500))), null, `${name} width`);
  }
  assert.equal(read(change("WebP", (b, v) => v.setUint16(find(b, "VP8 ") + 14, 16383, true))), null, "lossy WebP");
  assert.equal(read(change("lossless WebP", (b, v) => v.setUint32(find(b, "VP8L") + 9, 0x0fffffff, true))), null, "lossless WebP");
  for (const name of ["WebP with alpha", "moving WebP"]) assert.equal(read(change(name, b => b.set([0xff, 0xff, 0xff], find(b, "VP8X") + 12))), null, `${name}, the canvas`);
  // The canvas looks small, but one picture inside is not.
  assert.equal(read(change("moving WebP", b => b.set([0xff, 0xff, 0], find(b, "ANMF") + 14))), null, "a frame");
  assert.equal(read(change("moving WebP", (b, v) => { const at = ["VP8 ", "VP8L"].map(k => [k, find(b, k)]).find(x => x[1] > 0); if (at[0] === "VP8 ") v.setUint16(at[1] + 14, 16383, true); else v.setUint32(at[1] + 9, 0x0fffffff, true); })), null, "the picture in a frame");
});

test("damaged and disguised files are refused", () => {
  for (const name in GOOD) {
    const b = bytes(name);
    for (const part of [0.3, 0.6, 0.9]) assert.equal(read(b.subarray(0, Math.floor(b.length * part))), null, `${name} cut at ${part}`);
    assert.equal(read(b.subarray(0, b.length - 3)), null, `${name} without its end`);
  }
  // Two sizes: the small one first for the check, the huge one for the browser.
  const j = bytes("JPEG"), s = (() => { for (let i = 2; ; i += 2 + (j[i + 2] << 8 | j[i + 3])) if (j[i + 1] === 0xc0) return [i, i + 2 + (j[i + 2] << 8 | j[i + 3])]; })();
  assert.equal(read(Uint8Array.from([...j.subarray(0, s[1]), ...j.subarray(s[0], s[1]), ...j.subarray(s[1])])), null, "a second size in a JPEG");
  const p = bytes("PNG"); assert.equal(read(Uint8Array.from([...p.subarray(0, 33), ...p.subarray(8, 33), ...p.subarray(33)])), null, "a second size in a PNG");
  for (const text of ["<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>".repeat(2), "GIF89a" + "x".repeat(60), "BM" + "x".repeat(60), "", "\x89PNG"]) assert.equal(read(new TextEncoder().encode(text)), null, text.slice(0, 12));
  assert.equal(read(change("PNG", (b, v) => v.setUint32(33, 0xfffffff0))), null, "a chunk longer than the file");
  // No file may stop the server: whatever the bytes, there is an answer.
  let seed = 7; const next = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8;
  for (const name in GOOD) for (let n = 0; n < 400; n++) { const r = read(change(name, b => { for (let k = 0; k < 6; k++) b[next() % b.length] = next() & 255; })); assert.ok(r === null || (r.w <= MAX_SIDE && r.h <= MAX_SIDE)); }
});
