import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const skip = new Set([".git", "node_modules", "vendor", ".next", ".open-next", ".wrangler", "cases"]);
const walk = dir => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).filter(f => !skip.has(f.name)).flatMap(f => f.isDirectory() ? walk(path.join(dir, f.name)) : [path.join(dir, f.name)]);
const files = walk("");
const read = f => fs.readFileSync(path.join(root, f), "utf8");

test("nothing in the repository makes branches or pull requests", () => {
  assert.equal(files.filter(f => /(^|\/)(dependabot\.ya?ml|renovate\.json5?|\.renovaterc.*)$/.test(f)).join(), "");
  for (const f of files.filter(f => f.startsWith(".github/workflows/"))) assert.doesNotMatch(read(f), /(contents|pull-requests): write|write-all|pull_request|git push/, f);
});

test("every link between the documents leads to a file", () => {
  const broken = [];
  for (const f of files.filter(f => f.endsWith(".md"))) {
    const text = read(f).replace(/```[^]*?```/g, "");
    for (const [, a, b] of text.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)) {
      const link = (a ?? b).split("#")[0];
      if (!link || /^[a-z]+:/i.test(link)) continue;
      if (!fs.existsSync(path.join(root, path.dirname(f), decodeURIComponent(link)))) broken.push(`${f}: ${link}`);
    }
  }
  assert.deepEqual(broken, []);
});
