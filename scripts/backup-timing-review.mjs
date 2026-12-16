// Preserve current local drafts separately from initial candidates and production lyrics.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { buildCatalog, root } from "./lib/timing-review-catalog.mjs";
import { csv, lineIssues, tableRows, validateDraft } from "../tools/timing-review/model.js";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  if (index < 0) return fallback;
  assert.ok(args[index + 1] && !args[index + 1].startsWith("--"), `Missing ${name}`);
  return args[index + 1];
};
const output = path.resolve(option("--output", fileURLToPath(new URL("lyrics/timing-review/current/", root))));
const storage = path.resolve(option("--storage", process.env.YONEZU_TIMING_STORAGE || fileURLToPath(new URL("../.yonezu-timing-review/", root))));
const checkLive = args.includes("--check-live");
const checkOnly = args.includes("--check") || checkLive;
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const catalog = await buildCatalog();
const snapshots = [];
const manifest = checkOnly ? JSON.parse(await fs.readFile(path.join(output, "manifest.json"), "utf8")) : {
  format: "yonezu-current-timing-backup-v1", exportedAt: new Date().toISOString(), timezone: "Asia/Taipei",
  purpose: "Current editable karaoke/review drafts; automatic timings retain their listening-pending status",
  preservesOriginalRecords: true, songs: [], summary: null,
};
assert.equal(manifest.format, "yonezu-current-timing-backup-v1");
if (checkOnly) assert.deepEqual(manifest.songs.map(song => song.id), catalog.songs.map(song => song.id));
const lineRows = [], wordRows = [], pendingRows = [], songRows = [];
for (const song of catalog.songs) {
  const recordPath = path.join(checkOnly ? path.join(output, "records") : storage, `${song.id}.json`);
  const recordBytes = await fs.readFile(recordPath);
  const record = JSON.parse(recordBytes);
  assert.ok(typeof record.revision === "string" && record.revision.length, `${song.id}: missing saved revision`);
  const draft = validateDraft(record.draft, song);
  const draftBytes = Buffer.from(JSON.stringify(draft, null, 2) + "\n");
  const issues = draft.lines.map((line, index) => lineIssues(line, draft.lines[index - 1], draft.lines[index + 1], "word"));
  const wordReady = issues.filter(reasons => !reasons.length).length;
  const passedLine = draft.lines.filter(line => line.review.status === "passed" && line.review.level === "line").length;
  const passedWord = draft.lines.filter(line => line.review.status === "passed" && line.review.level === "word").length;
  const entry = { id: song.id, title: song.title, youtubeId: song.youtubeId, sourceFingerprint: song.sourceFingerprint,
    sourceSha256: song.sourceSha256, revision: record.revision,
    recordFile: `records/${song.id}.json`, recordSha256: hash(recordBytes),
    draftFile: `drafts/${song.id}.json`, draftSha256: hash(draftBytes),
    lines: draft.lines.length, words: draft.lines.reduce((n, line) => n + line.words.length, 0),
    wordTimingCompleteLines: wordReady, wordTimingPendingLines: draft.lines.length - wordReady,
    passedLine, passedWord };
  if (checkOnly) {
    assert.deepEqual(entry, manifest.songs.find(item => item.id === song.id), `${song.id}: manifest/source mismatch`);
    assert.deepEqual(await fs.readFile(path.join(output, entry.draftFile)), draftBytes, `${song.id}: plain draft mismatch`);
  } else {
    await fs.mkdir(path.join(output, "records"), { recursive: true });
    await fs.mkdir(path.join(output, "drafts"), { recursive: true });
    await fs.writeFile(path.join(output, entry.recordFile), recordBytes);
    await fs.writeFile(path.join(output, entry.draftFile), draftBytes);
    manifest.songs.push(entry);
  }
  snapshots.push(entry);
  songRows.push({ songId: song.id, title: song.title, lines: entry.lines, words: entry.words,
    wordTimingCompleteLines: wordReady, wordTimingPendingLines: entry.wordTimingPendingLines,
    lineListeningPassed: passedLine, wordListeningPassed: passedWord, revision: record.revision });
  lineRows.push(...tableRows(song, draft));
  for (const [index, line] of draft.lines.entries()) {
    if (issues[index].length) pendingRows.push({ songId: song.id, title: song.title, line: index + 1,
      text: line.text, start: line.start, end: line.end, issues: issues[index].join("；"),
      reviewStatus: line.review.status, reviewLevel: line.review.level || "line", note: line.review.note });
    for (const [unit, word] of line.words.entries()) wordRows.push({ songId: song.id, title: song.title,
      line: index + 1, unit: unit + 1, text: word.text, reading: word.reading, start: word.start, end: word.end,
      lineStart: line.start, lineEnd: line.end, wordTimingComplete: !issues[index].length,
      reviewStatus: line.review.status, reviewLevel: line.review.level || "line",
      wordListeningPassed: line.review.status === "passed" && line.review.level === "word",
      candidateBasis: line.candidateBasis || "", flags: (line.candidateFlags || []).join(";"),
      score: word.score ?? null, note: line.review.note });
  }
}
const summary = { songs: snapshots.length, lines: lineRows.length, words: wordRows.length,
  wordTimingCompleteLines: snapshots.reduce((n, song) => n + song.wordTimingCompleteLines, 0),
  wordTimingPendingLines: pendingRows.length, passedLine: snapshots.reduce((n, song) => n + song.passedLine, 0),
  passedWord: snapshots.reduce((n, song) => n + song.passedWord, 0) };
if (checkOnly) assert.deepEqual(summary, manifest.summary);
else manifest.summary = summary;
for (const [name, rows] of [["songs", songRows], ["line-timing", lineRows], ["word-timing", wordRows], ["pending-lines", pendingRows]]) {
  const bytes = Buffer.from(csv(rows));
  if (checkOnly) assert.deepEqual(await fs.readFile(path.join(output, `${name}.csv`)), bytes, `${name}: CSV mismatch`);
  else await fs.writeFile(path.join(output, `${name}.csv`), bytes);
}
if (!checkOnly || checkLive) {
  for (const song of snapshots) assert.equal(hash(await fs.readFile(path.join(storage, `${song.id}.json`))), song.recordSha256,
    `${song.id}: local draft changed while backing up; export again before upload`);
}
if (!checkOnly) await fs.writeFile(path.join(output, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log(`${checkOnly ? "Verified" : "Backed up"} ${summary.songs} songs / ${summary.lines} lines / ${summary.words} word units`);
console.log(`${summary.wordTimingCompleteLines} lines have complete word timing; ${summary.wordTimingPendingLines} pending. Listening approvals: ${summary.passedLine} line / ${summary.passedWord} word.`);
console.log(checkLive ? "Snapshot matches every current local record byte for byte." : output);
