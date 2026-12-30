// Makes the small pictures that lists show, from the full ones in public/designs: node scripts/make-stills.mjs
// Run it again after adding or changing a design. A unit test fails when one is missing.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const designs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "designs");
for (const size of [640, 960]) {
  let total = 0, n = 0;
  fs.rmSync(path.join(designs, String(size)), { recursive: true, force: true });
  for (const dir of ["motion", "screens"]) {
    fs.mkdirSync(path.join(designs, String(size), dir), { recursive: true });
    await Promise.all(fs.readdirSync(path.join(designs, dir)).filter(f => f.endsWith(".png")).map(async f => {
      const to = path.join(designs, String(size), dir, f.replace(/png$/, "webp"));
      await sharp(path.join(designs, dir, f)).resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality: 92, smartSubsample: true, effort: 6 }).toFile(to);
      total += fs.statSync(to).size; n++;
    }));
  }
  console.log(`${n} pictures of ${size}, ${Math.round(total / 1024 / n)} KB each`);
}
