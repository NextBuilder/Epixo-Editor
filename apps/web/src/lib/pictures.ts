// Reads the real size of an uploaded picture from the file itself. A tiny file can unpack into a huge picture and crash the
// browser of everyone who sees it, so the size is known before it is kept.
export const MAX_SIDE = 4096;
export type Picture = { type: "png" | "jpg" | "webp"; w: number; h: number };

const at = (b: Uint8Array, i: number, text: string) => [...text].every((c, n) => b[i + n] === c.charCodeAt(0));

// Every chunk must fit inside the file, starting with the size and ending with the end mark.
function png(b: Uint8Array, v: DataView) {
  if (v.getUint32(8) !== 13 || !at(b, 12, "IHDR")) return null;
  let data = false;
  for (let i = 8; i + 12 <= b.length; i += 12 + v.getUint32(i)) {
    if (i + 12 + v.getUint32(i) > b.length || (i > 8 && at(b, i + 4, "IHDR"))) return null;
    data ||= at(b, i + 4, "IDAT");
    if (at(b, i + 4, "IEND")) return data ? { w: v.getUint32(16), h: v.getUint32(20) } : null;
  }
  return null;
}

// The size is in the frame header, which comes before the picture data. A second header would be a trick.
function jpg(b: Uint8Array, v: DataView) {
  let size: { w: number; h: number } | null = null;
  for (let i = 2; i + 4 <= b.length; ) {
    if (b[i] !== 0xff) return null;
    const mark = b[i + 1];
    if (mark === 0xff) { i++; continue; }
    if (mark === 0x01 || (mark >= 0xd0 && mark <= 0xd7)) { i += 2; continue; }
    const length = v.getUint16(i + 2);
    if (length < 2 || i + 2 + length > b.length) return null;
    if (mark === 0xda) {
      for (let end = b.length - 2; end >= i + 2 + length; end--) if (b[end] === 0xff && b[end + 1] === 0xd9) return size;
      return null;
    }
    if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) {
      if (size || length < 8) return null;
      size = { h: v.getUint16(i + 5), w: v.getUint16(i + 7) };
    }
    i += 2 + length;
  }
  return null;
}

// The frame says how large the canvas is, and each picture inside says it again. The largest one counts.
function webp(b: Uint8Array, v: DataView) {
  const end = v.getUint32(4, true) + 8, three = (i: number) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)) + 1;
  if (end > b.length) return null;
  let w = 0, h = 0, data = false;
  const add = (x: number, y: number) => { w = Math.max(w, x); h = Math.max(h, y); };
  const walk = (from: number, to: number): boolean => {
    for (let i = from; i < to; ) {
      if (i + 8 > to) return false;
      const size = v.getUint32(i + 4, true), body = i + 8;
      if (body + size > to) return false;
      if (at(b, i, "VP8X")) { if (size < 10) return false; add(three(body + 4), three(body + 7)); }
      else if (at(b, i, "VP8 ")) {
        if (size < 10 || b[body + 3] !== 0x9d || b[body + 4] !== 0x01 || b[body + 5] !== 0x2a) return false;
        add(v.getUint16(body + 6, true) & 0x3fff, v.getUint16(body + 8, true) & 0x3fff);
        data = true;
      } else if (at(b, i, "VP8L")) {
        if (size < 5 || b[body] !== 0x2f) return false;
        const bits = v.getUint32(body + 1, true);
        add((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
        data = true;
      } else if (at(b, i, "ANMF")) {
        if (size < 16) return false;
        add(three(body + 6), three(body + 9));
        if (!walk(body + 16, body + size)) return false;
      }
      i = body + size + (size & 1);
    }
    return true;
  };
  return walk(12, end) && data ? { w, h } : null;
}

// The kind and size of a picture, or null when it is damaged, larger than 4096 × 4096, or not a picture.
export function readPicture(data: ArrayBuffer): Picture | null {
  const b = new Uint8Array(data), v = new DataView(data);
  if (b.length < 30) return null;
  const type = at(b, 1, "PNG\r\n\x1a\n") && b[0] === 0x89 ? "png" : b[0] === 0xff && b[1] === 0xd8 ? "jpg" : at(b, 0, "RIFF") && at(b, 8, "WEBP") ? "webp" : null;
  const size = type && { png, jpg, webp }[type](b, v);
  return size && size.w > 0 && size.h > 0 && size.w <= MAX_SIDE && size.h <= MAX_SIDE ? { type: type!, ...size } : null;
}
