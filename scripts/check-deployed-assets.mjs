// Test deployment verification against isolated local fixtures, never production.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const directory = await fs.mkdtemp(path.join(os.tmpdir(), "yonezu-deploy-check-"));
const content = new Map([["index.html", "<html>this build</html>"], ["sw.js", "const version = 1;"], ["app.js", "console.log('this build');"]]);
for (const [file, body] of content) await fs.writeFile(path.join(directory, file), body);
await fs.writeFile(path.join(directory, "_headers"), "/*\n X-Test: value\n");
let mode = "correct";
let indexRequests = 0;
const server = http.createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");
  const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  assert.equal(request.headers["cache-control"], "no-cache");
  assert.equal(url.search, "", "Verify the actual deployed asset path without query-string rewrites");
  if (!content.has(file) || mode === "missing" && file === "app.js") { response.writeHead(404); response.end(); return; }
  if (file === "index.html") indexRequests++;
  response.end(file === "index.html" && (mode === "stale" || mode === "retry" && indexRequests === 1) ? "<html>old build</html>" : content.get(file));
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const url = `http://127.0.0.1:${server.address().port}/`;
const run = attempts => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [fileURLToPath(new URL("./verify-deployed-assets.mjs", import.meta.url)),
    "--url", url, "--dist", directory, "--attempts", String(attempts), "--delay-ms", "0", "--report", path.join(directory, "receipt.json")]);
  let output = "";
  child.stdout.on("data", bytes => { output += bytes; }); child.stderr.on("data", bytes => { output += bytes; });
  child.once("error", reject); child.once("exit", code => resolve({ code, output }));
});
try {
  const correct = await run(1); assert.equal(correct.code, 0, correct.output);
  let receipt = JSON.parse(await fs.readFile(path.join(directory, "receipt.json"), "utf8"));
  assert.equal(receipt.assetCount, 3); assert.equal(receipt.status, "passed");
  // Exclude the previous receipt from subsequent scans using a reserved file.
  await fs.rename(path.join(directory, "receipt.json"), path.join(directory, "_routes.json"));
  mode = "stale"; const stale = await run(1); assert.notEqual(stale.code, 0);
  receipt = JSON.parse(await fs.readFile(path.join(directory, "receipt.json"), "utf8"));
  assert.ok(receipt.mismatches.some(file => file.path === "index.html"));
  await fs.rename(path.join(directory, "receipt.json"), path.join(directory, "_routes.json"));
  mode = "missing"; const missing = await run(1); assert.notEqual(missing.code, 0);
  receipt = JSON.parse(await fs.readFile(path.join(directory, "receipt.json"), "utf8"));
  assert.ok(receipt.mismatches.some(file => file.path === "app.js" && file.error === "HTTP 404"));
  await fs.rename(path.join(directory, "receipt.json"), path.join(directory, "_routes.json"));
  mode = "retry"; indexRequests = 0; const retried = await run(2); assert.equal(retried.code, 0, retried.output);
  receipt = JSON.parse(await fs.readFile(path.join(directory, "receipt.json"), "utf8"));
  assert.equal(receipt.attempts, 2); assert.equal(receipt.status, "passed");
  console.log("PASS deployment verification: exact assets, reserved config exclusion, stale HTML rejection, missing asset rejection, and propagation retry");
} finally {
  await new Promise(resolve => server.close(resolve));
  assert.equal(path.dirname(directory), os.tmpdir()); assert.ok(path.basename(directory).startsWith("yonezu-deploy-check-"));
  await fs.rm(directory, { recursive: true, force: true });
}
