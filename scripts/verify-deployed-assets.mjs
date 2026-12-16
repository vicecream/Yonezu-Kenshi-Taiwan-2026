// Compare the public Pages deployment to the exact built files, not just HTTP 200.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  if (index < 0) return fallback;
  assert.ok(args[index + 1] && !args[index + 1].startsWith("--"), `Missing ${name}`);
  return args[index + 1];
};
const site = new URL(option("--url", process.env.SITE_URL || "https://yonezu-kenshi-taiwan-2026.pages.dev/"));
assert.ok(site.protocol === "https:" || site.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname), "Use HTTPS or a local verification server");
assert.ok(!site.username && !site.password && !site.search && !site.hash && site.pathname === "/", "A site root URL is required");
const directory = path.resolve(option("--dist", "dist"));
const attempts = Number(option("--attempts", "6"));
const delay = Number(option("--delay-ms", "5000"));
assert.ok(Number.isInteger(attempts) && attempts > 0 && attempts <= 12);
assert.ok(Number.isFinite(delay) && delay >= 0 && delay <= 10000);
const reportFile = option("--report", null);
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const excluded = new Set(["_headers", "_redirects", "_routes.json", ".assetsignore"]);
async function files(relative = "") {
  const result = [];
  for (const item of await fs.readdir(path.join(directory, relative), { withFileTypes: true })) {
    const name = relative ? `${relative}/${item.name}` : item.name;
    if (item.isDirectory()) result.push(...await files(name));
    else if (item.isFile() && !excluded.has(name)) result.push(name);
  }
  return result.sort();
}
const expected = await Promise.all((await files()).map(async file => {
  const bytes = await fs.readFile(path.join(directory, file));
  return { path: file, sha256: digest(bytes), bytes: bytes.length };
}));
assert.ok(expected.some(file => file.path === "index.html") && expected.some(file => file.path === "sw.js"), "Build the complete production app before verification");
const report = { checkedAt: new Date().toISOString(), siteUrl: site.href, commit: process.env.GITHUB_SHA || null,
  status: "checking", assetCount: expected.length, attempts: 0, files: expected, mismatches: [] };
for (let attempt = 1; attempt <= attempts; attempt++) {
  let cursor = 0;
  const mismatches = [];
  await Promise.all(Array.from({ length: Math.min(4, expected.length) }, async () => {
    while (cursor < expected.length) {
      const file = expected[cursor++];
      try {
        const url = new URL(file.path === "index.html" ? "./" : file.path.split("/").map(encodeURIComponent).join("/"), site);
        const response = await fetch(url, { cache: "no-store", headers: { "Cache-Control": "no-cache" }, signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const actual = digest(new Uint8Array(await response.arrayBuffer()));
        if (actual !== file.sha256) throw new Error("SHA-256 differs from this build");
      } catch (error) { mismatches.push({ path: file.path, error: error.message }); }
    }
  }));
  report.attempts = attempt;
  report.mismatches = mismatches.sort((a, b) => a.path.localeCompare(b.path));
  if (!mismatches.length) { report.status = "passed"; break; }
  console.log(`Deployment verification ${attempt}/${attempts}: ${mismatches.length} files pending; ${mismatches.slice(0, 3).map(item => `${item.path}: ${item.error}`).join("; ")}`);
  if (attempt < attempts) await new Promise(resolve => setTimeout(resolve, delay));
}
report.finishedAt = new Date().toISOString();
if (report.status !== "passed") report.status = "failed";
if (reportFile) {
  await fs.mkdir(path.dirname(path.resolve(reportFile)), { recursive: true });
  await fs.writeFile(reportFile, JSON.stringify(report, null, 2) + "\n");
}
assert.equal(report.status, "passed", `Public deployment does not match this build: ${report.mismatches.map(item => item.path).join(", ")}`);
console.log(`Verified ${expected.length} public assets byte for byte: ${site.href}`);
