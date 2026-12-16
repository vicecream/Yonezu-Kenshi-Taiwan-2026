// Real local audio decoding/clock checks in a copy of a review, not human listening.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { startServer } from "../tools/timing-review/server.mjs";

const [entry, reviewFile, audioFile] = process.argv.slice(2);
if (!entry || !reviewFile || !audioFile) throw new Error("Pass Playwright Core ESM entry, saved review JSON and the matching original audio file.");
const { chromium } = await import(pathToFileURL(path.resolve(entry)).href);
const original = await fs.readFile(reviewFile);
const record = JSON.parse(original);
const lineIndex = record.draft.lines.findIndex(line => line.wordAlignment && line.words.some((word, index) => line.words[index + 1]?.start - word.end > .05));
assert.ok(lineIndex >= 0, "Review must contain a real audio alignment with a word gap");
const line = record.draft.lines[lineIndex];
const digest = createHash("sha256").update(await fs.readFile(audioFile)).digest("hex");
assert.ok([line.wordAlignment.audioSha256, line.wordAlignment.alignmentAudioSha256].includes(digest), "Use the exact original audio identified by the alignment");
const storage = await fs.mkdtemp(path.join(os.tmpdir(), "yonezu-continuity-audio-"));
await fs.writeFile(path.join(storage, record.draft.songId + ".json"), original);
const output = path.resolve("artifacts/timing-review/qa-editor-karaoke/actual-audio");
await fs.mkdir(output, { recursive: true });
const running = await startServer({ port: 0, storage, includeCandidates: false });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const report = { basis: "Exact original audio decoded in browser; saved timings checked against its media clock in isolated storage. No human listening or live YouTube verification.",
  songId: record.draft.songId, audioSha256: digest, line: lineIndex + 1, checks: [], errors: [] };
const check = (name, value) => { assert.ok(value, name); report.checks.push(name); console.log("PASS " + name); };
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, locale: "zh-TW" });
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => report.errors.push(error.message));
  await page.route(/^https?:\/\/(?!localhost:)/, route => route.abort());
  await page.goto(running.url + "#" + record.draft.songId);
  await page.locator("#workspace:not([hidden])").waitFor();
  await page.locator(`[data-line="${lineIndex}"]`).click();
  await page.locator("#word-panel summary").click();
  await page.locator("#audio-file").setInputFiles(path.resolve(audioFile));
  await page.waitForFunction(() => document.querySelector("audio").readyState >= 2);
  const wordIndex = line.words.findIndex((word, index) => line.words[index + 1]?.start - word.end > .05);
  const time = (line.words[wordIndex].end + line.words[wordIndex + 1].start) / 2;
  await page.evaluate(time => { document.querySelector("audio").currentTime = time; }, time);
  await page.waitForFunction(index => document.querySelector(`#line-jp [data-word-index="${index}"]`)?.classList.contains("is-held"), wordIndex);
  check("Real audio gap retains its preceding word and table row", await page.locator(`#words [data-word-row="${wordIndex}"]`).getAttribute("aria-current") === "true");
  await page.locator(".editor").screenshot({ path: path.join(output, "gap-desktop.png") });
  await page.locator("#bridge-word-gaps").uncheck();
  await page.waitForFunction(() => !document.querySelector("#line-jp .is-current"));
  check("Raw mode exposes the same gap on the real media clock", !await page.locator("#words [aria-current]").count());
  await page.locator("#bridge-word-gaps").check();
  const onset = line.words[wordIndex + 1].start;
  await page.evaluate(time => { document.querySelector("audio").currentTime = time; }, onset);
  await page.waitForFunction(index => document.querySelector("#line-jp .is-current")?.dataset.wordIndex === String(index), wordIndex + 1);
  check("Real audio seeking switches to the next word at its recorded onset", await page.locator("#line-jp .is-current").count() === 1);
  await page.locator("#play-line").click();
  await page.waitForFunction(() => !document.querySelector("audio").paused && Boolean(document.querySelector("#line-jp .is-current")));
  check("Real audio playback advances the highlight and table together", await page.locator("#words [aria-current]").count() === 1);
  await page.locator("#toggle-play").click();
  await page.setViewportSize({ width: 390, height: 844 });
  check("Actual lyrics and continuity controls fit mobile", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator(".editor").screenshot({ path: path.join(output, "mobile.png") });
  check("Original saved review remains byte-for-byte unchanged", Buffer.compare(original, await fs.readFile(reviewFile)) === 0);
  check("No browser errors", report.errors.length === 0);
} finally {
  await fs.writeFile(path.join(output, "results.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await running.close();
  assert.equal(path.dirname(storage), os.tmpdir()); assert.ok(path.basename(storage).startsWith("yonezu-continuity-audio-"));
  await fs.rm(storage, { recursive: true, force: true });
}
