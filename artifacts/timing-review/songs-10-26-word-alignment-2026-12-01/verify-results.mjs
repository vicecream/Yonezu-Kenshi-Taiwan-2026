// Read back the batch and export an inspectable snapshot. Never writes review storage.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { buildCatalog } from "../../../scripts/lib/timing-review-catalog.mjs";
import { csv, lineIssues, tableRows, validateDraft, wordSegments } from "../../../tools/timing-review/model.js";

const directory = path.dirname(fileURLToPath(import.meta.url));
const report = JSON.parse(await fs.readFile(path.join(directory, "report.json"), "utf8"));
assert.ok(["complete", "complete-with-pending-lines"].includes(report.state), "Wait for the entire batch");
const catalog = await buildCatalog();
const service = await (await fetch(new URL("api/catalog", report.base))).json();
const taipeiDate = value => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
const completedDate = taipeiDate(Date.now());
const result = { format: "yonezu-songs-10-26-word-alignment-result-v1", date: completedDate,
  startedDate: taipeiDate(report.startedAt), timezone: "Asia/Taipei",
  runId: report.runId, listeningPerformed: false, manualBoundsUnchanged: true,
  originalLyricsAndTranslationsUnchanged: true, lineApprovalsPreserved: 0, newWordApprovalsAdded: 0,
  backup: report.backup, songs: [], unselectedDraftChangesDuringRun: [] };
const words = [], lines = [], pending = [];
let alignedWords = 0;
for (const entry of report.songs) {
  const song = catalog.songs.find(song => song.id === entry.id);
  const response = await fetch(new URL(`api/song/${song.id}`, report.base));
  assert.equal(response.status, 200);
  const current = await response.json();
  assert.equal(current.revision, entry.savedRevision || entry.originalRevision, `${song.id}: new edits after batch`);
  assert.equal(current.song.sourceFingerprint, song.sourceFingerprint);
  const draft = validateDraft(current.draft, song);
  const before = JSON.parse(await fs.readFile(path.join(report.backup, `${song.id}.json`), "utf8")).draft;
  const unresolved = new Map(entry.unresolved.map(item => [item.line - 1, item]));
  let fresh = 0, ready = 0, passed = 0;
  for (const [i, line] of draft.lines.entries()) {
    const old = before.lines[i];
    for (const key of ["start", "end", "text", "translation", "sourceStart", "sourceEnd", "baselineStart", "baselineEnd", "units"]) {
      assert.deepEqual(line[key], old[key], `${song.id}#${i + 1}: ${key}`);
    }
    assert.equal(line.review.note, old.review.note);
    if (old.review.status === "passed" && old.review.level === "line") {
      passed++;
      for (const key of Object.keys(old.review).filter(key => key !== "timingSignature")) assert.deepEqual(line.review[key], old.review[key]);
    }
    if (line.review.status === "passed" && line.review.level === "word") {
      assert.deepEqual(line.review, old.review, "No new word approvals");
    }
    const valid = !lineIssues(line, draft.lines[i - 1], draft.lines[i + 1], "word").length;
    if (valid) ready++;
    const freshLine = line.wordAlignment?.runId === report.runId;
    if (freshLine) {
      fresh++; alignedWords += line.words.length;
      assert.ok(valid); assert.ok(!unresolved.has(i));
      assert.equal(wordSegments(line).map(segment => segment.text).join(""), line.text);
      assert.ok(line.words.every(word => word.start >= line.start && word.end <= line.end));
    } else {
      assert.deepEqual(line, old, `${song.id}#${i + 1}: failed or skipped line must remain unchanged`);
      assert.ok(unresolved.has(i), "Unchanged line must have an explicit pending reason");
    }
    const status = freshLine ? "automatic-candidate; listening pending" : valid ? "retained-existing; batch retry pending" : "pending";
    for (const [j, word] of line.words.entries()) words.push({ number: catalog.songs.indexOf(song) + 1,
      songId: song.id, title: song.title, line: i + 1, word: j + 1, text: word.text, reading: word.reading,
      start: word.start, end: word.end, lineStart: line.start, lineEnd: line.end, status, score: word.score ?? null,
      flags: (line.candidateFlags || []).join(";"), runId: line.wordAlignment?.runId || "" });
    if (unresolved.has(i)) pending.push({ number: catalog.songs.indexOf(song) + 1, songId: song.id, title: song.title,
      line: i + 1, text: line.text, start: line.start, end: line.end, skipped: Boolean(unresolved.get(i).skipped),
      reason: unresolved.get(i).reason, currentWordReady: valid, status: "pending; no listening approval added" });
  }
  assert.equal(fresh, entry.alignedLines);
  assert.equal(ready, entry.afterWordReady);
  assert.equal(fresh + unresolved.size, draft.lines.length);
  result.lineApprovalsPreserved += passed;
  result.songs.push({ number: catalog.songs.indexOf(song) + 1, id: song.id, title: song.title,
    lines: draft.lines.length, alignedThisRun: fresh, needsReAlignment: unresolved.size,
    skippedMissingBounds: entry.skipped.length, currentWordReady: ready, words: draft.lines.reduce((n, line) => n + line.words.length, 0),
    preservedLineApprovals: passed, revision: current.revision });
  lines.push(...tableRows(song, draft));
  await fs.writeFile(path.join(directory, `${song.id}-final-draft.json`), JSON.stringify(draft, null, 2) + "\n");
}
for (const original of JSON.parse(await fs.readFile(path.join(directory, "unselected-before.json"), "utf8"))) {
  const bytes = await fs.readFile(path.join(service.storage, `${original.id}.json`));
  if (createHash("sha256").update(bytes).digest("hex") !== original.sha256) result.unselectedDraftChangesDuringRun.push(original.id);
}
result.summary = { songs: result.songs.length, lines: lines.length,
  analyzedLines: report.summary.eligibleLines, skippedMissingBounds: report.summary.skippedLines,
  alignedThisRun: result.songs.reduce((n, song) => n + song.alignedThisRun, 0),
  needsReAlignment: pending.length, currentWordReady: result.songs.reduce((n, song) => n + song.currentWordReady, 0),
  words: words.length, alignedWords };
assert.equal(result.summary.songs, 17); assert.equal(result.summary.lines, 629);
assert.equal(result.summary.analyzedLines, 627); assert.equal(result.summary.skippedMissingBounds, 2);
assert.equal(result.lineApprovalsPreserved, 94);
assert.deepEqual(pending.filter(line => line.skipped).map(line => [line.songId, line.line]), [["NineteenNinetyOne", 18], ["IrisOut", 44]]);
result.verifiedAt = new Date().toISOString();
for (const [name, rows] of [["songs", result.songs], ["all-words", words], ["all-lines", lines], ["pending-lines", pending]]) {
  await fs.writeFile(path.join(directory, `${name}.csv`), csv(rows));
}
await fs.writeFile(path.join(directory, "result.json"), JSON.stringify(result, null, 2) + "\n");
const summary = `${completedDate} 第 10–26 首逐字／詞追加分析\n` +
  `17 首、629 句；627 句依保存的人工區段分析，2 句缺結束時間維持待補。\n` +
  `本輪新對齊 ${result.summary.alignedThisRun} 句、${alignedWords} 個字／詞單位；${pending.length} 句仍需重新對齊或補時間。\n` +
  `目前逐字結構完整 ${result.summary.currentWordReady} 句，包含保留的既有資料；結構完整不等於人工聽校通過。\n` +
  `629 句起訖、原文、翻譯及註記未變；94 筆整句通過保留，沒有新增逐字通過。\n` +
  `未執行人工聽校。來源影片原音與 WAV 雜湊、模型輸出、完整備份位置見 report.json。\n` +
  `執行代號：${report.runId}\n備份：${report.backup}\n`;
await fs.writeFile(path.join(directory, "summary.txt"), summary);
const table = ["| 編號 | 歌曲 | 句數 | 本輪新對齊 | 本輪待補 | 目前逐字結構完整 |", "|---|---|---:|---:|---:|---:|",
  ...result.songs.map(song => `| ${song.number} | 〈${song.title}〉 | ${song.lines} | ${song.alignedThisRun} | ${song.needsReAlignment} | ${song.currentWordReady} |`)].join("\n");
await fs.writeFile(path.join(directory, "README.md"), `# 第 10–26 首逐字／詞追加分析\n\n${summary.split("\n").slice(1, 6).join("\n\n")}\n\n${table}\n\n` +
  `- [逐首統計](songs.csv) · [逐字／詞 CSV](all-words.csv) · [逐句 CSV](all-lines.csv) · [待補清單](pending-lines.csv)\n` +
  `- [結果與保存版本](result.json) · [模型與原音核對報告](report.json) · [校對頁驗證](browser-qa.json)\n` +
  `- 每首的 \`<歌曲 ID>-final-draft.json\` 可供校對頁接續；\`<歌曲 ID>-candidates.json\` 保存本輪候選。\n\n` +
  `〈1991〉第 18 句及〈IRIS OUT〉第 44 句缺少結束時間，保留原資料。其他未通過完整覆蓋、時間順序、句內範圍或分數檢查的片段，也保留原資料。模型無法可靠細分的詞組維持分組，沒有按字數平均分配。\n\n` +
  `瀏覽器驗證使用這批真實候選的隔離副本及合成播放時鐘，只驗證顯示與螢光進度；不代表真實 YouTube 播放或人工聽校。重新整理 [本機校對頁](http://localhost:5176/) 即可載入已保存的草稿。\n`);
console.log(JSON.stringify({ ...result.summary, preservedLineApprovals: result.lineApprovalsPreserved,
  unselectedChanges: result.unselectedDraftChangesDuringRun }));
