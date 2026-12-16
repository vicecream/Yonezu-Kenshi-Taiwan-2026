// Timing/display regressions only. These checks do not attest to singing accuracy.
import assert from "node:assert/strict";
import { connectWordBoundaries, wordPlayback, timingSignature, lineIssues } from "../tools/timing-review/model.js";

const line = { text: "まるでこの", start: 14.83, end: 19,
  words: [
    { text: "ま", reading: "ま", start: 15.733, end: 16.05 },
    { text: "る", reading: "る", start: 16.05, end: 16.553 },
    { text: "で", reading: "で", start: 16.553, end: 16.573 },
    { text: "こ", reading: "こ", start: 17.433, end: 17.453 },
    { text: "の", reading: "の", start: 17.953, end: 18.353 },
  ], review: { status: "passed", level: "word", note: "Keep this note" } };
const before = structuredClone(line);
const current = (time, options) => wordPlayback(line, time, options).findIndex(state => state.current);
assert.equal(current(15.7), -1, "Never highlight before the first measured onset");
assert.equal(current(16.05), 1, "Switch at the exact next onset");
assert.equal(current(16.56), 2, "Very short measured tokens remain reachable");
assert.equal(current(17), 2, "Hold the previous token across a gap");
assert.deepEqual(wordPlayback(line, 17)[2], { current: true, held: true, sung: true, fill: 1 });
assert.equal(current(17, { bridgeGaps: false }), -1, "Raw mode shows the measured gap");
assert.equal(current(17.433), 3);
assert.equal(wordPlayback(line, 17.433)[3].held, false);
assert.equal(current(18.4), -1, "Do not extend the final word into trailing silence");
assert.equal(current(19), -1);
assert.equal(current(null), -1);
assert.equal(current(16.05), 1, "Seeking backward recomputes from media time");
assert.deepEqual(line, before, "Playback never mutates timing or approvals");

const overlapping = structuredClone(line);
overlapping.words[0].end = 16.8;
for (const bridgeGaps of [true, false]) {
  const state = wordPlayback(overlapping, 16.2, { bridgeGaps });
  assert.equal(state.filter(word => word.current).length, 1, "Overlaps have a single current word");
  assert.equal(state[1].current, true);
}
assert.equal(connectWordBoundaries(line), 2);
assert.deepEqual(line.words.map(word => word.start), before.words.map(word => word.start));
assert.deepEqual(line.words.slice(0, -1).map(word => word.end), line.words.slice(1).map(word => word.start));
assert.equal(line.words.at(-1).end, before.words.at(-1).end);
assert.equal(line.start, before.start); assert.equal(line.end, before.end);
assert.equal(line.review.status, "pending"); assert.equal(line.review.note, before.review.note);
assert.deepEqual(lineIssues(line, null, null, "word"), []);
line.review = { status: "passed", level: "word", note: "Rechecked", timingSignature: timingSignature(line) };
const connected = structuredClone(line);
assert.equal(connectWordBoundaries(line), 0);
assert.deepEqual(line, connected, "A repeated connection keeps an unchanged approval");
assert.equal(connectWordBoundaries(overlapping), 3, "Normalize overlaps as well as gaps");

for (const mutate of [
  line => { line.words[3].start = line.words[2].start; },
  line => { line.words[3].start = null; },
  line => { line.words[3].end = line.end + 1; },
  line => { line.words.splice(2, 1); },
]) {
  const bad = structuredClone(before); mutate(bad);
  const unchanged = structuredClone(bad);
  assert.throws(() => connectWordBoundaries(bad));
  assert.deepEqual(bad, unchanged, "Invalid connection is atomic, including approvals");
}
const single = { text: "ま", start: 1, end: 4, words: [{ text: "ま", reading: "ま", start: 2, end: 3 }], review: { status: "pending", note: "" } };
assert.equal(connectWordBoundaries(single), 0);
assert.equal(wordPlayback(single, 3.5)[0].current, false);
console.log("PASS gap holds, raw mode, exact onsets, overlaps, trailing silence, atomic connections and review invalidation");
