import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";
import { SONG_LYRICS } from "../src/song-lyrics.js";
import { applyReviewedTiming, mapReviewedUnits, measuredProgress } from "../src/services/reviewed-timing.js";

const read = async name => JSON.parse(await fs.readFile(new URL(name, import.meta.url), "utf8"));
const data = await read("../src/generated/review-timing.json");
const manifest = await read("../lyrics/timing-review/current/manifest.json");
const original = JSON.stringify(SONG_LYRICS);
let ready = 0, pending = 0, missingEnd = 0, savedMissingEnd = 0;
for (const profile of data.songs) {
  const base = SONG_LYRICS.find(song => song.id === profile.id);
  const song = applyReviewedTiming(base, profile);
  assert.notEqual(song, base, `${profile.id}: profile must match the real song`);
  const draft = await read(`../lyrics/timing-review/current/drafts/${profile.id}.json`);
  for (const [index, line] of profile.lines.entries()) {
    const source = draft.lines[index];
    assert.equal(song.lyrics[index].time, source.start);
    assert.equal(song.lyrics[index].endTime, source.end);
    assert.equal(song.lyrics[index].sourceTime, base.lyrics[index].sourceTime);
    assert.equal(song.lyrics[index].tr, base.lyrics[index].tr);
    assert.equal(line.wordReviewed, !!line.words && source.review.status === "passed" && source.review.level === "word", "Only explicit word listening approvals survive");
    if (!line.end) missingEnd++;
    if (source.end === null) savedMissingEnd++;
    if (!line.words) { pending++; continue; }
    ready++;
    assert.notEqual(source.review.status, "needs-fix");
    assert.deepEqual(line.words, source.words.map(({text,reading,start,end}) => ({text,reading,start,end})));
    const timings = mapReviewedUnits(Array.from(line.text), line.words);
    assert.ok(timings.some(Boolean));
    for (const timing of timings.filter(Boolean)) {
      assert.ok(line.words.some(word => word.start === timing.start));
      assert.ok(line.words.some(word => word.end === timing.end));
    }
  }
  assert.equal(applyReviewedTiming(base, {...profile, youtubeId: "wrong-video"}), base);
  assert.equal(applyReviewedTiming(base, {...profile, lines: [{...profile.lines[0], text: "wrong text"}, ...profile.lines.slice(1)]}), base);
}
assert.equal(JSON.stringify(SONG_LYRICS), original, "Authoring baselines must stay unchanged");
assert.equal(data.snapshotAt, manifest.exportedAt);
assert.equal(data.songs.length, 27);
assert.equal(ready + pending, 1049);
assert.equal(missingEnd, savedMissingEnd, "Keep unmeasured last-line ends null");
for (const forbidden of ["reviewer", "note", "timingSignature", "sourceFingerprint", "wordAlignment", "candidateBasis"]) {
  assert.ok(!JSON.stringify(data).includes(`"${forbidden}":`));
}
assert.deepEqual(mapReviewedUnits(["a", "b"], [{text:"ab",start:1,end:2}]), [{start:1,end:2},{start:1,end:2}]);
assert.deepEqual(mapReviewedUnits(["ab"], [{text:"a",start:1,end:2},{text:"b",start:3,end:4}]), [{start:1,end:4}]);
assert.deepEqual(mapReviewedUnits(["wrong"], [{text:"ab",start:1,end:2}]), [null]);
assert.deepEqual(measuredProgress(1,1,1.01), {fill:0,current:true,sung:false});
assert.deepEqual(measuredProgress(1.01,1,1.01), {fill:1,current:false,sung:true});
assert.deepEqual(measuredProgress(0,null,null), {fill:0,current:false,sung:false});
const context = {window:{}};
vm.runInNewContext(await fs.readFile(new URL("../karaoke-sources.js", import.meta.url), "utf8"), context);
const strict = context.window.KARAOKE_SOURCES.mapUnitsToReferenceTimings(["a","missing"],["あ"],[{start:1,end:1.01}],{fillMissing:false});
assert.equal(strict.timings[0].end, 1.01, "Do not lengthen short measured units");
assert.equal(strict.timings[1], null, "Do not interpolate unmatched romaji");
console.log(`Verified ${ready} word-timed / ${pending} pending lines, exact source bounds, no fabricated clocks or approvals`);
