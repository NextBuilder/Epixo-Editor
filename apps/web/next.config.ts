import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");

// public/_headers covers files; pages and the API send the same security headers, taken from its first block.
const security = read("public/_headers").split(/\n\s*\n/)[0].split("\n").slice(1).map(line => {
  const i = line.indexOf(":");
  return { key: line.slice(0, i).trim(), value: line.slice(i + 1).trim() };
});
const site = read("wrangler.jsonc").match(/"SITE_URL":\s*"([^"]+)"/)![1];

const config: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_SITE_URL: site },
  async rewrites() {
    return [{ source: "/editor", destination: "/editor/index.html" }];
  },
  async headers() {
    return [{ source: "/:path*", headers: security }];
  },
};

initOpenNextCloudflareForDev();

export default config;
