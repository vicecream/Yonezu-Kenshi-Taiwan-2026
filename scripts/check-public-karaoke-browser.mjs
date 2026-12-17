// Real DOM + saved timing data; controlled media clock, no streaming certification.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { youtubeFixture } from "./lib/youtube-fixture.mjs";
const { chromium } = await import(pathToFileURL(path.resolve(process.argv[2])).href);
const data = JSON.parse(await fs.readFile(new URL("../src/generated/review-timing.json", import.meta.url), "utf8"));
const base = process.env.YONEZU_QA_BASE_URL || "http://localhost:4186/";
const output = process.env.YONEZU_QA_OUTPUT || "artifacts/karaoke-v3.2.0";
await fs.mkdir(output, {recursive:true});
const report = {base, mediaMode:"Saved production timing + controlled YouTube clock; live streaming not verified", songs:[], errors:[]};
const browser = await chromium.launch({channel:"msedge",headless:true});
try {
  const context = await browser.newContext({viewport:{width:390,height:844},locale:"zh-TW",serviceWorkers:"block"});
  const page = await context.newPage();
  page.on("pageerror",error=>report.errors.push(error.message));
  const remoteProviders = [];
  page.on("request", request => { if (/api\.amll|lrclib|netease|qq\.com/.test(request.url())) remoteProviders.push(request.url()); });
  await page.route("https://www.youtube.com/iframe_api*",route=>route.fulfill({contentType:"text/javascript",body:youtubeFixture}));
  await page.route(/fonts\.(googleapis|gstatic)\.com/,route=>route.abort());
  await page.goto(base + "#/song/" + data.songs[0].id);
  const ready = async profile => {
    await page.waitForFunction(({id,count}) => window.__ytTest?.instances.at(-1)?.id === id
      && document.querySelectorAll('.lyric-line[data-karaoke-source^="review-"]').length === count
      && !document.getElementById("reading-btn").disabled, {id:profile.youtubeId,count:profile.lines.length});
    await page.waitForFunction(() => !document.getElementById("karaoke-source-status-text").textContent.includes("LRC"));
    await page.evaluate(() => { const player=__ytTest.instances.at(-1);player.emit("onReady");player.emit("onStateChange",1); });
  };
  const seek = async time => {
    await page.evaluate(time => __ytTest.instances.at(-1).seekTo(time), time);
    // App refresh is driven by its normal playback timer.
    await page.waitForTimeout(200);
  };
  const assertFillVisible = async (row, label) => {
    await row.locator('.karaoke-current').first().waitFor({ state: 'attached' });
    const glyphs = await row.locator('.karaoke-current.karaoke-text, .karaoke-current .karaoke-text').evaluateAll(elements => elements
      .filter(element => element.getBoundingClientRect().width > 0)
      .map(element => {
        const css = getComputedStyle(element);
        return { text: element.textContent, image: css.backgroundImage, clip: css.backgroundClip, progress: css.getPropertyValue('--karaoke-word-progress') };
      }));
    assert.ok(glyphs.length, label + ': current text must remain visible');
    for (const glyph of glyphs) {
      assert.equal(glyph.clip, 'text', label + ': gradient must be clipped to ' + glyph.text);
      assert.match(glyph.image, /linear-gradient/, label + ': missing fill for ' + glyph.text);
      assert.ok(Number(glyph.progress) >= 0 && Number(glyph.progress) <= 1);
    }
  };
  for (const profile of data.songs) {
    await page.evaluate(id => location.hash="#/song/"+id, profile.id);
    await ready(profile);
    assert.equal(await page.locator("#karaoke-btn").getAttribute("aria-pressed"), "true");
    assert.match(await page.locator("#karaoke-btn").getAttribute("aria-label"), /逐字/);
    const rows = await page.locator(".lyric-line").evaluateAll(rows => rows.map(row=>({start:Number(row.dataset.time),kind:row.dataset.karaokeSource,
      times:[...row.querySelectorAll(".lyric-jp .karaoke-unit[data-karaoke-start]")].map(unit=>({start:Number(unit.dataset.karaokeStart),end:Number(unit.dataset.karaokeEnd)}))})));
    for (const [index,row] of rows.entries()) {
      const saved=profile.lines[index];
      assert.equal(row.start,saved.start);
      assert.equal(row.kind,saved.words ? "review-word" : "review-pending", `${profile.id}:${index+1}: source text must map`);
      if (!saved.words) assert.equal(row.times.length,0);
      else {
        assert.ok(row.times.length);
        for(const timing of row.times) {
          assert.ok(saved.words.some(word=>word.start===timing.start));
          assert.ok(saved.words.some(word=>word.end===timing.end));
        }
      }
    }
    const index=profile.lines.findIndex((line,i)=>line.words?.length>2 && (!profile.lines[i+1] || line.end<=profile.lines[i+1].start));
    assert.ok(index>=0);
    const row=page.locator(".lyric-line").nth(index);
    const times=rows[index].times;
    for(const unit of [times[0],times[Math.floor(times.length/2)],times.at(-1),times[0]]) {
      await seek((unit.start+unit.end)/2);
      assert.equal(await row.getAttribute("class").then(value=>value.includes("active")),true);
      assert.ok(await row.locator(".lyric-jp .karaoke-current").count()>0,profile.id+": current measured unit");
      await assertFillVisible(row, profile.id);
    }
    await page.evaluate(()=>__ytTest.instances.at(-1).emit("onStateChange",2));
    const paused=await row.locator(".karaoke-current").evaluateAll(units=>units.map(unit=>unit.style.getPropertyValue("--karaoke-word-progress")));
    await page.waitForTimeout(220);
    assert.deepEqual(await row.locator(".karaoke-current").evaluateAll(units=>units.map(unit=>unit.style.getPropertyValue("--karaoke-word-progress"))),paused);
    await page.evaluate(()=>__ytTest.instances.at(-1).emit("onStateChange",1));
    // Contextual romanization stays unchanged; clocks map only to measured spans.
    await page.locator("#reading-btn").click();
    await seek((times[0].start+times[0].end)/2);
    assert.ok(await row.locator(".lyric-jp .karaoke-current").count()>0, profile.id+": romaji-only timing");
    await page.locator("#reading-btn").click();
    await page.waitForFunction(()=>document.querySelector(".lyric-romaji")?.textContent.trim());
    await seek((times[0].start+times[0].end)/2);
    assert.ok(await row.locator(".lyric-jp .karaoke-current").count()>0);
    const romajiTimes=await row.locator(".lyric-romaji .karaoke-unit[data-karaoke-start]").evaluateAll(units=>units.map(unit=>[Number(unit.dataset.karaokeStart),Number(unit.dataset.karaokeEnd)]));
    assert.ok(romajiTimes.length,profile.id+": romanization has measured mapping");
    for(const [start,end] of romajiTimes) assert.ok(profile.lines[index].words.some(word=>word.start===start) && profile.lines[index].words.some(word=>word.end===end));
    await page.locator("#reading-btn").click();
    const pendingIndex=profile.lines.findIndex((line,i)=>!line.words && line.end && (!profile.lines[i+1] || line.end<=profile.lines[i+1].start));
    if (pendingIndex>=0) {
      const pendingLine=profile.lines[pendingIndex];
      await seek((pendingLine.start+pendingLine.end)/2);
      assert.equal(await page.locator(".karaoke-current").count(),0,profile.id+": no estimated pending words");
      assert.ok(await page.locator(".lyric-line.active .karaoke-pending-note").isVisible());
    }
    const gapIndex=profile.lines.findIndex((line,i)=>line.end && profile.lines[i+1]?.start>line.end+.2);
    if(gapIndex>=0) {
      await seek(profile.lines[gapIndex].end+.1);
      assert.equal(await page.locator(".lyric-line.active").count(),0,profile.id+": interlude clears active line");
      assert.equal(await page.locator(".karaoke-current").count(),0);
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    report.songs.push({id:profile.id,lines:rows.length,wordLines:rows.filter(row=>row.kind==="review-word").length,checks:"exact timing, first/middle/last/backward, pause, kana/both, mobile"});
    console.log("PASS "+profile.id);
  }
  assert.equal(remoteProviders.length,0,"Saved profiles never call remote lyric providers");
  // Reproduce disappearing kana from the reported M八七 line with the real
  // review-word style, both themes and every reading mode. Layout-only fixtures
  // without data-karaoke-source="review-word" miss this cascade conflict.
  const m87 = data.songs.find(song => song.id === "M87");
  await page.evaluate(() => location.hash = "#/song/M87");
  await ready(m87);
  const m87Index = m87.lines.findIndex(line => line.text.includes("君が望むなら"));
  assert.ok(m87Index >= 0);
  const m87Row = page.locator('.lyric-line').nth(m87Index);
  const m87Words = m87.lines[m87Index].words;
  assert.ok(m87Words?.length);
  for (const theme of ['dark', 'light']) {
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const mode of ['kana', 'romaji', 'both']) {
        const original = await m87Row.locator('.lyric-jp').textContent();
        const translation = await m87Row.locator('.lyric-zh').textContent();
        for (const word of m87Words) {
          for (const fraction of [.25, .5, .75]) {
            await seek(word.start + (word.end - word.start) * fraction);
            await assertFillVisible(m87Row, `M87 ${theme} ${width} ${mode}`);
            assert.equal(await m87Row.locator('.lyric-jp').textContent(), original);
            assert.equal(await m87Row.locator('.lyric-zh').textContent(), translation);
          }
        }
        if (mode === 'kana') {
          const sample = m87Words.find(word => word.text.includes('それ')) || m87Words[0];
          await seek((sample.start + sample.end) / 2);
          await assertFillVisible(m87Row, `M87 screenshot ${theme} ${width}`);
          await m87Row.screenshot({ path: path.join(output, `m87-fill-${theme}-${width}.png`) });
        }
        await page.locator('#reading-btn').click();
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      console.log(`PASS M87 fill stays visible: ${theme}, ${width}px, kana/romaji/both, 25/50/75%`);
    }
  }
  await page.evaluate(()=>location.hash="#/song/MelancholyKitchen");
  const mel=data.songs.find(song=>song.id==="MelancholyKitchen");
  await ready(mel);
  const first=mel.lines.findIndex(line=>line.words);
  await seek((mel.lines[first].words[1].start+mel.lines[first].words[1].end)/2);
  await page.screenshot({path:path.join(output,"melancholy-kitchen-mobile.png"),fullPage:true});
  await page.setViewportSize({width:1440,height:1000});
  await page.screenshot({path:path.join(output,"melancholy-kitchen-desktop.png"),fullPage:true});
  await page.locator("#karaoke-btn").click();
  assert.equal(await page.locator(".karaoke-current").count(),0);
  await page.reload();
  await ready(mel);
  assert.equal(await page.locator("#karaoke-btn").getAttribute("aria-pressed"),"false","Explicit off preference persists");
  assert.equal(report.errors.length,0);
} finally {
  await fs.writeFile(path.join(output,"report.json"),JSON.stringify(report,null,2)+"\n");
  await browser.close();
}
