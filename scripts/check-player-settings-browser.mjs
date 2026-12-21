// Real browser layout and interactions with a controlled YouTube API clock.
// This verifies rate commands and state, not live YouTube audio or streaming.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { youtubeFixture } from "./lib/youtube-fixture.mjs";

const { chromium } = await import(pathToFileURL(path.resolve(process.argv[2])).href);
const base = process.env.YONEZU_QA_BASE_URL || "http://localhost:4174/";
const output = path.resolve(process.env.YONEZU_QA_OUTPUT || "artifacts/player-settings-2026-12-21");
await fs.mkdir(output, { recursive: true });
const report = { mediaMode: "Controlled YouTube API fixture; live audio not verified", checks: [], errors: [] };
const check = (name, condition) => { assert.ok(condition, name); report.checks.push(name); };
const browser = await chromium.launch({ channel: "msedge", headless: true });
const rates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const sizes = { small: 0.85, normal: 1, large: 1.2, xlarge: 1.4, xxlarge: 1.7 };

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "zh-TW", colorScheme: "dark", serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", error => report.errors.push(error.message));
  await page.route("https://www.youtube.com/iframe_api*", route => route.fulfill({ contentType: "text/javascript", body: youtubeFixture.replace("return [.5,.75,1,1.25,1.5,2]", `return window.__supportedRates || ${JSON.stringify(rates)}`) }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());

  if (process.env.YONEZU_CAPTURE_BEFORE === "1") {
    await page.goto("https://yonezu-kenshi-taiwan-2026.pages.dev/#/song/Lemon");
    await page.locator("#lyrics-list .lyric-line").first().waitFor();
    await page.waitForFunction(() => window.__ytTest?.instances.length > 0);
    await page.evaluate(() => { const player = window.__ytTest.instances.at(-1); player.emit("onReady"); player.emit("onStateChange", 1); });
    await page.waitForFunction(() => document.getElementById("reading-btn")?.disabled === false);
    await page.locator("#venue-btn").click();
    await page.screenshot({ path: path.join(output, "01-before-mobile.png") });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: path.join(output, "02-before-desktop.png") });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const ready = async () => {
    await page.waitForFunction(() => window.__ytTest?.instances.length > 0);
    await page.evaluate(() => { const player = window.__ytTest.instances.at(-1); player.emit("onReady"); player.emit("onStateChange", 1); player.time = 35; });
    await page.waitForFunction(() => document.getElementById("reading-btn")?.disabled === false);
  };
  const open = () => page.locator("#settings-btn").click();
  const close = () => page.locator("#settings-close").click();
  const fontSizes = () => page.locator("#lyrics-list .lyric-line").first().evaluate(line => Object.fromEntries([".lyric-jp", ".lyric-jp rt", ".lyric-romaji", ".lyric-zh"].map(selector => [selector, parseFloat(getComputedStyle(line.querySelector(selector)).fontSize)])));

  await page.goto(base + "#/song/Lemon");
  await ready();
  await open();
  check("Settings uses a labelled native modal", await page.locator("#song-settings").evaluate(dialog => dialog.open && dialog.matches(":modal") && Boolean(document.getElementById(dialog.getAttribute("aria-labelledby")))));
  for (const rate of rates) {
    await page.selectOption("#playback-rate", String(rate));
    check(`Rate x${rate} reaches the player`, await page.evaluate(() => window.__ytTest.instances.at(-1).rate) === rate);
  }
  await page.locator("#playback-rate").focus();
  const songHash = await page.evaluate(() => location.hash);
  await page.keyboard.press("ArrowLeft");
  check("Arrow keys in settings do not change songs", await page.evaluate(() => location.hash) === songHash);
  await page.selectOption("#playback-rate", "0.25");
  await page.selectOption("#lyric-size", "large");
  await page.locator("#autoscroll-btn").click();
  await page.keyboard.press("Escape");
  check("Escape closes the dialog and restores focus", await page.locator("#song-settings").evaluate(dialog => !dialog.open) && await page.locator("#settings-btn").evaluate(button => document.activeElement === button));
  await page.reload();
  await ready();
  await open();
  check("Size, speed and autoscroll persist after reload", await page.locator("#lyric-size").inputValue() === "large" && await page.locator("#playback-rate").inputValue() === "0.25" && await page.locator("#autoscroll-btn").getAttribute("aria-pressed") === "false");
  await close();
  if (await page.locator("#pip-btn").isVisible()) {
    await page.locator("#pip-btn").click();
    await page.waitForFunction(() => window.documentPictureInPicture?.window?.document.querySelector(".document-pip"));
    await open();
    await page.selectOption("#lyric-size", "xxlarge");
    check("Open PiP receives lyric size changes", await page.evaluate(() => window.documentPictureInPicture.window.document.querySelector(".document-pip").style.getPropertyValue("--lyric-scale")) === "1.7");
    await page.evaluate(() => window.documentPictureInPicture.window.close());
    await close();
  } else report.pip = "Document PiP unavailable in this browser";
  await page.locator("#next-song").click();
  await ready();
  await open();
  check("Size and speed survive changing songs", ["large", "xxlarge"].includes(await page.locator("#lyric-size").inputValue()) && await page.locator("#playback-rate").inputValue() === "0.25" && await page.evaluate(() => window.__ytTest.instances.at(-1).rate) === 0.25);
  await page.evaluate(() => { window.__supportedRates = [0.5, 1, 2]; window.__ytTest.instances.at(-1).emit("onStateChange", 1); });
  check("Unsupported rates are disabled and actual fallback is shown", await page.locator('#playback-rate option[value="0.25"]').isDisabled() && await page.locator("#playback-rate").inputValue() === "0.5");
  await close();
  await page.evaluate(() => location.hash = "#/song/Lemon");
  await ready();
  await open();
  while (await page.locator("#reading-value").innerText() !== "假名＋拼音") await page.locator("#reading-btn").click();
  await close();

  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    for (const venue of [false, true]) {
      if (await page.locator("#song-page").evaluate(page => page.classList.contains("venue")) !== venue) await page.locator("#venue-btn").click();
      await open();
      await page.selectOption("#lyric-size", "normal");
      const standard = await fontSizes();
      for (const [value, scale] of Object.entries(sizes)) {
        await page.selectOption("#lyric-size", value);
        const current = await fontSizes();
        check(`${width}px ${venue ? "simple" : "video"} ${value}: all lyric layers scale together`, Object.keys(standard).every(key => Math.abs(current[key] / standard[key] - scale) < 0.015));
        check(`${width}px ${value}: no document or dialog overflow`, await page.evaluate(() => { const dialog = document.getElementById("song-settings"); return document.documentElement.scrollWidth <= innerWidth + 1 && dialog.scrollWidth <= dialog.clientWidth + 1; }));
      }
      await close();
      check(`${width}px: inactive lyrics remain readable`, await page.locator("#lyrics-list .lyric-line:not(.active)").first().evaluate(line => Number(getComputedStyle(line).opacity) === 1));
      check(`${width}px: settings stays reachable in the control bar`, await page.locator("#settings-btn").isVisible());
      await page.locator("#settings-btn").scrollIntoViewIfNeeded();
      check(`${width}px: settings touch target is at least 44px`, await page.locator("#settings-btn").evaluate(button => button.getBoundingClientRect().height >= 44 && button.getBoundingClientRect().width >= 44));
    }
    if (width === 390 || width === 1440) {
      await page.screenshot({ path: path.join(output, `03-lyrics-${width}.png`) });
      await open();
      await page.screenshot({ path: path.join(output, `04-settings-dark-${width}.png`) });
      await page.locator("#song-settings [data-theme-toggle]").click();
      await page.screenshot({ path: path.join(output, `05-settings-light-${width}.png`) });
      check(`${width}px: theme label follows the chosen theme`, await page.locator("[data-theme-value]").innerText() === "淺色");
      await page.locator("#song-settings [data-theme-toggle]").click();
      await close();
    }
  }
  await open();
  await page.locator("#settings-close").focus();
  await page.keyboard.press("Shift+Tab");
  check("Keyboard focus stays within settings", await page.evaluate(() => document.getElementById("song-settings").contains(document.activeElement)));
  await page.evaluate(() => location.hash = "#/guide");
  await page.waitForFunction(() => !document.getElementById("song-settings").open);
  check("Leaving the song closes settings", true);
  await page.evaluate(() => { localStorage.setItem("yonezu-lyric-size", "invalid"); localStorage.setItem("yonezu-playback-rate", "99"); location.hash = "#/song/Lemon"; });
  await page.reload();
  await ready();
  await open();
  check("Invalid saved values safely fall back", await page.locator("#lyric-size").inputValue() === "normal" && await page.locator("#playback-rate").inputValue() === "1");
  await close();
  await context.setOffline(true);
  await page.locator("#app-banner.show").waitFor();
  check("Offline notice does not cover the player controls", await page.evaluate(() => document.getElementById("app-banner").getBoundingClientRect().bottom <= document.querySelector(".player-controls").getBoundingClientRect().top));
  await open();
  await page.selectOption("#lyric-size", "xxlarge");
  check("Cached page can change lyric size while offline", await page.locator("#song-page").evaluate(page => page.style.getPropertyValue("--lyric-scale")) === "1.7");
  await context.setOffline(false);
  check("No uncaught browser errors", report.errors.length === 0);
  console.log(`PASS ${report.checks.length} player settings checks; screenshots: ${output}`);
} catch (error) {
  report.failure = error.stack;
  throw error;
} finally {
  await fs.writeFile(path.join(output, "checks.json"), JSON.stringify(report, null, 2) + "\n");
  await browser.close();
}
