// Isolated UI regression checks. Synthetic media clocks are not live singing verification.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { startServer } from "../tools/timing-review/server.mjs";
import { createDraft } from "../tools/timing-review/model.js";

if (!process.argv[2]) throw new Error("Pass the installed Playwright Core ESM entry.");
const { chromium } = await import(pathToFileURL(path.resolve(process.argv[2])).href);
const storage = await fs.mkdtemp(path.join(os.tmpdir(), "yonezu-editor-karaoke-"));
const output = path.resolve("artifacts/timing-review/qa-editor-karaoke");
await fs.mkdir(output, { recursive: true });
const running = await startServer({ port: 0, storage, includeCandidates: false });
const song = running.catalog.songs.find(song => song.id === "Flamingo");
const draft = createDraft(song, { useCandidates: false });
assert.equal(draft.lines[0].units.length, 4, "Four explicit timing spans in the isolated fixture");
const spans = [[16.4, 17.1], [17.3, 17.9], [18.1, 19], [19, 19.7]];
draft.lines[0].start = 16.31; draft.lines[0].end = 20.57;
draft.lines[0].words = draft.lines[0].units.map((unit, i) => ({ ...unit, start: spans[i][0], end: spans[i][1] }));
await fs.writeFile(path.join(storage, "Flamingo.json"), JSON.stringify({ revision: "synthetic-editor-karaoke", draft }));
const browser = await chromium.launch({ channel: "msedge", headless: true });
const report = { mediaMode: "Synthetic YouTube API/clock and browser-decoded silent WAV; isolated storage; no live YouTube or listening attestation", checks: [], errors: [] };
const check = (name, value) => { assert.ok(value, name); report.checks.push(name); console.log("PASS " + name); };
const fixture = `window.YT = { Player: class {
  constructor(id, options) { this.time = 0; this.state = 2; window.__yt = this;
    this.element = document.createElement('iframe'); document.getElementById(id).replaceWith(this.element);
    setTimeout(() => options.events.onReady({target:this}), 0); }
  getCurrentTime(){return this.time} getPlayerState(){return this.state}
  playVideo(){this.state=1} pauseVideo(){this.state=2} seekTo(time){this.time=time}
  setPlaybackRate(){} destroy(){this.state=2;this.element.remove()}
}}; window.onYouTubeIframeAPIReady();`;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1050 }, locale: "zh-TW" });
  const page = await context.newPage(); page.setDefaultTimeout(12000);
  page.on("pageerror", error => report.errors.push(error.message));
  await page.route(/^https?:\/\/(?!localhost:)/, route => route.abort());
  await page.route("https://www.youtube.com/iframe_api", route => route.fulfill({ contentType: "text/javascript", body: fixture }));
  await page.goto(running.url + "#Flamingo");
  await page.locator("#workspace:not([hidden])").waitFor();
  const current = page.locator("#line-jp .is-current");
  const fill = index => page.locator(`#line-jp [data-word-index="${index}"]`).evaluate(el => parseFloat(el.style.getPropertyValue("--fill")));
  const setClock = (time, state = 1) => page.evaluate(({ time, state }) => { window.__yt.time = time; window.__yt.state = state; }, { time, state });
  const activeWord = index => page.waitForFunction(index => document.querySelector("#line-jp .is-current")?.dataset.wordIndex === String(index), index);
  const saved = () => page.waitForFunction(() => document.querySelector("#save-status").textContent === "修正已自動儲存到本機");
  check("Editor preserves original text and renders complete word groups", await page.locator("#line-jp").textContent() === draft.lines[0].text
    && await page.locator("#line-jp .karaoke-word").count() === 4);
  await page.locator("#connect-video").click();
  await page.waitForFunction(() => document.querySelector("#media-status").textContent.includes("已就緒"));
  await setClock(16.75); await activeWord(0);
  check("Currently sung word receives fluorescent progress and a non-color cue", Math.abs(await fill(0) - 50) < .1
    && await current.getAttribute("aria-current") === "true" && await current.evaluate(el => {
      const css = getComputedStyle(el); return css.backgroundImage !== "none" && css.textDecorationLine.includes("underline");
    }));
  await setClock(17.2);
  await page.waitForFunction(() => document.querySelector('#line-jp [data-word-index="0"]')?.classList.contains("is-held"));
  check("Continuous mode holds the previous word and its table row across a gap", await current.getAttribute("class").then(value => value.includes("is-held"))
    && await fill(0) === 100 && await fill(1) === 0
    && await page.locator('#words [data-word-row="0"]').getAttribute("aria-current") === "true"
    && await current.evaluate(el => getComputedStyle(el).textDecorationStyle === "dashed"));
  const beforePreview = JSON.parse(await fs.readFile(path.join(storage, "Flamingo.json"), "utf8"));
  await page.locator("#bridge-word-gaps").uncheck();
  await page.waitForFunction(() => !document.querySelector("#line-jp .is-current") && document.querySelectorAll("#line-jp .is-sung").length === 1);
  check("Raw preview shows measured gaps without changing stored times", await current.count() === 0 && await fill(1) === 0
    && JSON.stringify(JSON.parse(await fs.readFile(path.join(storage, "Flamingo.json"), "utf8"))) === JSON.stringify(beforePreview));
  await page.locator("#bridge-word-gaps").check();
  await setClock(17.3); await activeWord(1);
  check("At the next onset the hold clears and the next word takes over", await current.count() === 1
    && !await current.getAttribute("class").then(value => value.includes("is-held"))
    && await fill(1) === 0 && await page.locator('#words [data-word-row="1"]').getAttribute("aria-current") === "true");
  await setClock(17.6, 2); await activeWord(1);
  check("Pause retains the exact highlighted position", Math.abs(await fill(1) - 50) < .1);
  await setClock(18.5, 2); await activeWord(2);
  await page.locator("#rewind").click(); await activeWord(0);
  check("Rewinding resets later word fills", await fill(2) === 0 && await fill(3) === 0);
  await page.locator("#play-line").click();
  await page.waitForFunction(() => Math.abs(window.__yt.time - 16.01) < .001 && !document.querySelector("#line-jp .is-current"));
  check("Line audition preroll starts without premature highlighting", await fill(0) === 0);
  await page.locator("#loop").check(); await setClock(20.6);
  await page.waitForFunction(() => Math.abs(window.__yt.time - 16.01) < .001 && !document.querySelector("#line-jp .is-current"));
  check("Loop rewinds both editor and player progress", await fill(3) === 0
    && await page.locator("#preview-jp [data-word-index='3']").evaluate(el => parseFloat(el.style.getPropertyValue("--fill"))) === 0);
  await page.locator("#loop").uncheck(); await page.locator("#toggle-play").click();
  await setClock(draft.lines[1].start + .2);
  await page.waitForFunction(() => document.querySelector("#preview-state").textContent.startsWith("第 2 句"));
  await page.locator("#follow").uncheck(); await setClock(16.75); await activeWord(0);
  check("Editor uses its selected line when player preview follows another line", await page.locator("#line-title").innerText() === "第 1 句"
    && await page.locator("#preview-state").innerText().then(text => text.startsWith("第 2 句")));
  await page.locator("#word-panel summary").click();
  const start = page.locator('#words [data-word="0"][data-bound="start"]');
  await start.fill("16.6"); await saved(); await activeWord(0);
  await page.waitForFunction(() => Math.abs(parseFloat(document.querySelector('#line-jp [data-word-index="0"]').style.getPropertyValue('--fill')) - 30) < .1);
  check("Editing a word timing updates highlight without replacing input focus", await start.inputValue() === "16.6" && Math.abs(await fill(0) - 30) < .1);
  await page.locator("#line-end").fill("16.9"); await saved();
  check("Out-of-bounds word timings show plain text and a pending hint", await page.locator("#line-jp .karaoke-word").count() === 0
    && (await page.locator("#line-karaoke-status").innerText()).includes("尚未完整"));
  await page.locator("#line-end").fill("20.57"); await saved();
  await start.fill(""); await saved();
  check("Missing word timing never falls back to evenly divided highlighting", await page.locator("#line-jp .karaoke-word").count() === 0
    && await page.locator("#line-jp").textContent() === draft.lines[0].text);
  await start.fill("16.4"); await saved();
  await setClock(17.6, 2); await activeWord(1);
  await page.locator(".editor").screenshot({ path: path.join(output, "desktop.png") });
  await page.emulateMedia({ reducedMotion: "reduce" });
  check("Reduced motion keeps a steady indicator without animation", await current.evaluate(el => {
    const css = getComputedStyle(el); return css.animationName === "none" && css.transitionDuration === "0s";
  }));
  await page.setViewportSize({ width: 390, height: 844 });
  check("Highlighted lyric wraps without mobile document overflow", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator(".editor").screenshot({ path: path.join(output, "mobile.png") });
  await page.locator('[data-line="1"]').click();
  check("Switching to untimed lyrics clears the old highlight", await current.count() === 0 && await page.locator("#line-jp .karaoke-word").count() === 0
    && (await page.locator("#line-karaoke-status").innerText()).includes("尚未完整"));
  await page.locator('[data-line="0"]').click();
  const wav = Buffer.alloc(44 + 8000 * 2 * 25);
  wav.write("RIFF"); wav.writeUInt32LE(wav.length - 8, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(wav.length - 44, 40);
  await page.locator("#audio-file").setInputFiles({ name: "synthetic-highlight-silence.wav", mimeType: "audio/wav", buffer: wav });
  await page.waitForFunction(() => document.querySelector("audio").readyState >= 1);
  await page.evaluate(() => { document.querySelector("audio").currentTime = 17.6; }); await activeWord(1);
  check("Local audio seeking paints the same editor word", Math.abs(await fill(1) - 50) < .1);
  await page.evaluate(() => { document.querySelector("audio").currentTime = 17.2; }); await activeWord(0);
  check("Local audio gaps keep the connected preview and matching table row", await current.getAttribute("class").then(value => value.includes("is-held"))
    && await page.locator('#words [data-word-row="0"]').getAttribute("aria-current") === "true");
  await page.locator("#play-line").click(); await activeWord(0);
  check("Browser-decoded local audio advances the highlight during audition", await page.evaluate(() => !document.querySelector("audio").paused));
  await page.locator("#toggle-play").click();
  const record = JSON.parse(await fs.readFile(path.join(storage, "Flamingo.json"), "utf8"));
  check("Playback display creates no listening approvals", record.draft.lines.every(line => line.review.status === "pending"));
  await page.locator("#reviewer").fill("synthetic-continuity-test");
  await page.locator("#level").selectOption("word");
  await page.locator("#listened").check(); await page.locator("#pass").click(); await saved();
  check("Isolated fixture has a word approval before connection", JSON.parse(await fs.readFile(path.join(storage, "Flamingo.json"), "utf8")).draft.lines[0].review.status === "passed");
  await page.locator("#connect-word-bounds").click(); await saved();
  const connected = JSON.parse(await fs.readFile(path.join(storage, "Flamingo.json"), "utf8")).draft.lines[0];
  check("Connection persists exact next-onset ends and revokes the old approval", connected.words.slice(0, -1).every((word, index) => word.end === connected.words[index + 1].start)
    && connected.review.status === "pending" && connected.start === record.draft.lines[0].start && connected.end === record.draft.lines[0].end
    && connected.words.at(-1).end === record.draft.lines[0].words.at(-1).end
    && connected.words.every((word, index) => word.start === record.draft.lines[0].words[index].start));
  const downloadEvent = page.waitForEvent("download"); await page.locator("#export-words").click();
  const download = await downloadEvent;
  const exported = await fs.readFile(await download.path(), "utf8");
  check("Word CSV exports the connected timing", exported.includes('"16.4","17.3"') && exported.includes('"17.3","18.1"'));
  await page.reload(); await page.locator("#workspace:not([hidden])").waitFor();
  await page.locator("#word-panel summary").click();
  check("Reload keeps connected draft boundaries", await page.locator('#words [data-word="0"][data-bound="end"]').inputValue() === "17.3");
  check("No browser script errors", report.errors.length === 0);
} finally {
  await fs.writeFile(path.join(output, "results.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close(); await running.close();
  assert.equal(path.dirname(storage), os.tmpdir()); assert.ok(path.basename(storage).startsWith("yonezu-editor-karaoke-"));
  await fs.rm(storage, { recursive: true, force: true });
}
