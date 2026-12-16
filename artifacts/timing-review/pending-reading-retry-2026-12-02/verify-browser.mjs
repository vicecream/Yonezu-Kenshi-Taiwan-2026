// Check the saved real candidates on the local review page in isolated storage.
// The playback clock is synthetic. This is not a live YouTube/listening check.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startServer } from "../../../tools/timing-review/server.mjs";
import { lineIssues } from "../../../tools/timing-review/model.js";

const directory = path.dirname(fileURLToPath(import.meta.url));
const result = JSON.parse(await fs.readFile(path.join(directory, "result.json"), "utf8"));
const { chromium } = await import(pathToFileURL(path.resolve(process.argv[2])).href);
const storage = await fs.mkdtemp(path.join(os.tmpdir(), "yonezu-remaining-word-qa-"));
const snapshots = new Map();
for (const song of result.songs) {
  const draft = JSON.parse(await fs.readFile(path.join(directory, `${song.id}-final-draft.json`), "utf8"));
  const record = JSON.stringify({ revision: "read-only-snapshot", draft });
  snapshots.set(song.id, { draft, record });
  await fs.writeFile(path.join(storage, `${song.id}.json`), record);
}
const running = await startServer({ port: 0, storage });
const browser = await chromium.launch({ channel: "msedge", headless: true });
const report = { mode: "Real saved candidates; isolated review storage; synthetic YouTube API and playback clock; no live listening", songs: [], errors: [] };
const fixture = `window.YT={Player:class {
  constructor(id,options){this.time=0;this.state=2;window.__yt=this;this.el=document.createElement('iframe');document.getElementById(id).replaceWith(this.el);setTimeout(()=>options.events.onReady({target:this}),0)}
  getCurrentTime(){return this.time} getPlayerState(){return this.state} playVideo(){this.state=1} pauseVideo(){this.state=2} seekTo(t){this.time=t} setPlaybackRate(){} destroy(){this.el.remove()}
}};window.onYouTubeIframeAPIReady();`;
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, locale: "zh-TW" });
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => report.errors.push(error.message));
  await page.route(/^https?:\/\/(?!localhost:)/, route => route.abort());
  await page.route("https://www.youtube.com/iframe_api", route => route.fulfill({ contentType: "text/javascript", body: fixture }));
  for (const song of result.songs) {
    const { draft } = snapshots.get(song.id);
    const valid = (line, i) => !lineIssues(line, draft.lines[i - 1], draft.lines[i + 1], "word").length;
    const line = draft.lines.find((line, i) => line.wordAlignment?.runId === result.runId && valid(line, i)) || draft.lines.find(valid);
    assert.ok(line, `${song.id}: needs at least one new candidate for UI sampling`);
    await page.goto(`${running.url}?snapshot=${song.id}#${song.id}`);
    await page.locator("#workspace:not([hidden]):not([inert])").waitFor();
    await page.locator(`[data-line="${line.index}"]`).click();
    assert.equal(await page.locator("#line-jp").textContent(), line.text);
    assert.equal(await page.locator("#line-jp .karaoke-word").count(), line.words.length);
    assert.equal(Number(await page.locator("#line-start").inputValue()), line.start);
    assert.equal(Number(await page.locator("#line-end").inputValue()), line.end);
    await page.locator("#connect-video").click();
    await page.waitForFunction(() => document.querySelector("#video-placeholder").hidden);
    await page.locator("#follow").uncheck();
    await page.locator("#bridge-word-gaps").uncheck();
    const sample = line.words.map((word, index) => ({ index, start: word.start, end: Math.min(word.end, line.words[index + 1]?.start ?? line.end) }))
      .find(word => word.end > word.start);
    assert.ok(sample);
    const time = (sample.start + sample.end) / 2;
    await page.evaluate(time => { window.__yt.time = time; window.__yt.state = 2; }, time);
    await page.waitForFunction(index => document.querySelector("#line-jp .is-current")?.dataset.wordIndex === String(index), sample.index);
    const current = page.locator("#line-jp .is-current");
    assert.equal(await current.getAttribute("aria-current"), "true");
    assert.ok(await current.evaluate(el => getComputedStyle(el).backgroundImage !== "none" && getComputedStyle(el).textDecorationLine.includes("underline")));
    const check = { id: song.id, additionalCandidate: line.wordAlignment?.runId === result.runId, line: line.index + 1, word: sample.index + 1, time, renderedWords: line.words.length,
      originalTextPreserved: true, manualBoundsPreserved: true, fluorescentHighlight: true };
    if (["MelancholyKitchen", "Loser", "EineKleine"].includes(song.id)) {
      await page.locator("#line-jp").screenshot({ path: path.join(directory, `${song.id}-highlight.png`) });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${song.id}: mobile overflow`);
    check.mobileNoOverflow = true;
    if (song.id === "EineKleine") await page.locator(".editor").screenshot({ path: path.join(directory, "mobile-editor.png") });
    await page.setViewportSize({ width: 1440, height: 1000 });
    if (song.skippedMissingBounds) {
      await page.locator(`[data-line="${draft.lines.length - 1}"]`).click();
      assert.equal(await page.locator("#line-end").inputValue(), "");
      assert.equal(await page.locator("#line-jp .karaoke-word").count(), 0);
      check.missingEndRemainsPending = true;
    }
    assert.equal(await fs.readFile(path.join(storage, `${song.id}.json`), "utf8"), snapshots.get(song.id).record);
    check.storageUnchanged = true;
    report.songs.push(check); console.log(`PASS ${song.id}: real candidate rendering and synthetic-clock highlight`);
  }
  assert.equal(report.errors.length, 0);
  report.passed = true;
} finally {
  await fs.writeFile(path.join(directory, "browser-qa.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await running.close();
  assert.equal(path.dirname(storage), os.tmpdir()); assert.ok(path.basename(storage).startsWith("yonezu-remaining-word-qa-"));
  await fs.rm(storage, { recursive: true, force: true });
}
