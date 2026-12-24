// Writes src/data/icons.ts: the regular, bold and filled outline of every icon named in src/components/icons.tsx.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const names = [...new Set(["CheckCircle", "SealCheck", ...[...fs.readFileSync(path.join(root, "src/components/icons.tsx"), "utf8").matchAll(/make\(shapes\.(\w+)\)/g)].map(m => m[1])])].sort();

const outline = node => {
  if (!node) return "";
  if (Array.isArray(node)) return node.map(outline).join("");
  if (node.type === "path") return node.props.d;
  if (typeof node.type === "string") throw new Error(`<${node.type}> icons are not supported`);
  return outline(node.props.children);
};

let out = "export type Shape = readonly [regular: string, bold: string, fill: string];\n";
for (const name of names) {
  const weights = (await import(pathToFileURL(path.join(root, "node_modules/@phosphor-icons/react/dist/defs", `${name}.es.js`)).href)).default;
  out += `export const ${name}: Shape = ${JSON.stringify(["regular", "bold", "fill"].map(w => outline(weights.get(w))))};\n`;
}
fs.mkdirSync(path.join(root, "src/data"), { recursive: true });
fs.writeFileSync(path.join(root, "src/data/icons.ts"), out);
console.log(`${names.length} icons written`);
