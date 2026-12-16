// Read-only audit of the pronunciation retry and a merged 17-song snapshot.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { buildCatalog } from "../../../scripts/lib/timing-review-catalog.mjs";
import { csv, lineIssues, tableRows, validateDraft, wordSegments } from "../../../tools/timing-review/model.js";

const directory = path.dirname(fileURLToPath(import.meta.url));
const previous = path.resolve(directory, "../songs-10-26-word-alignment-2026-12-01");
const report = JSON.parse(await fs.readFile(path.join(directory, "report.json"), "utf8"));
const original = JSON.parse(await fs.readFile(path.join(previous, "report.json"), "utf8"));
const beforeRecords = JSON.parse(await fs.readFile(path.join(directory, "before-records.json"), "utf8"));
assert.ok(["complete", "complete-with-pending-lines"].includes(report.state));
assert.equal(report.summary.attemptedLines, 117);
const catalog = await buildCatalog();
const service = await (await fetch(new URL("api/catalog", report.base))).json();
const result = { format: "yonezu-word-alignment-reading-retry-result-v1", date: "2026-12-02", timezone: "Asia/Taipei",
  runId: report.runId, previousRunId: original.runId, listeningPerformed: false,
  manualBoundsUnchanged: true, originalLyricsAndTranslationsUnchanged: true,
  previousCandidatesUnchanged: true, lineApprovalsPreserved: 0, newWordApprovalsAdded: 0,
  backup: report.backup, pronunciationMapperSha256: createHash("sha256").update(await fs.readFile(new URL("../../../scripts/lib/phonetic_word_groups.py", import.meta.url))).digest("hex"),
  songs: [], unselectedDraftChangesDuringRun: [] };
const words = [], lines = [], pending = [];
let additionalWords = 0, previousCandidates = 0;
for (const oldEntry of original.songs) {
  const song = catalog.songs.find(song => song.id === oldEntry.id);
  const entry = report.songs.find(song => song.id === oldEntry.id);
  const beforeIdentity = beforeRecords.find(record => record.id === song.id);
  const current = await (await fetch(new URL(`api/song/${song.id}`, report.base))).json();
  assert.equal(current.revision, entry?.savedRevision || entry?.originalRevision || beforeIdentity.revision, `${song.id}: newer edits`);
  assert.equal(current.song.sourceFingerprint, song.sourceFingerprint);
  const draft = validateDraft(current.draft, song);
  const before = JSON.parse(await fs.readFile(path.join(previous, `${song.id}-final-draft.json`), "utf8"));
  if (entry) {
    const backup = JSON.parse(await fs.readFile(path.join(report.backup, `${song.id}.json`), "utf8"));
    assert.equal(backup.revision, beforeIdentity.revision); assert.deepEqual(backup.draft, before);
  }
  const oldPending = new Map(oldEntry.unresolved.map(item => [item.line - 1, item]));
  const unresolved = new Map((entry?.unresolved || oldEntry.unresolved).map(item => [item.line - 1, item]));
  let fresh = 0, ready = 0, passed = 0, unchangedCandidates = 0;
  for (const [i, line] of draft.lines.entries()) {
    const old = before.lines[i];
    for (const key of ["start", "end", "text", "translation", "sourceStart", "sourceEnd", "baselineStart", "baselineEnd", "units"]) assert.deepEqual(line[key], old[key], `${song.id}#${i + 1}: ${key}`);
    assert.equal(line.review.note, old.review.note);
    if (old.review.status === "passed" && old.review.level === "line") {
      passed++;
      for (const key of Object.keys(old.review).filter(key => key !== "timingSignature")) assert.deepEqual(line.review[key], old.review[key]);
    }
    if (line.review.status === "passed" && line.review.level === "word") assert.deepEqual(line.review, old.review);
    const valid = !lineIssues(line, draft.lines[i - 1], draft.lines[i + 1], "word").length;
    if (valid) ready++;
    const freshLine = line.wordAlignment?.runId === report.runId;
    const previousLine = line.wordAlignment?.runId === original.runId;
    if (freshLine) {
      fresh++; additionalWords += line.words.length;
      assert.ok(oldPending.has(i) && !oldPending.get(i).skipped);
      assert.ok(valid && !unresolved.has(i));
      assert.equal(wordSegments(line).map(segment => segment.text).join(""), line.text);
      assert.ok(line.words.every(word => word.start >= line.start && word.end <= line.end));
    } else assert.deepEqual(line, old, `${song.id}#${i + 1}: non-adopted lines remain identical`);
    if (previousLine) unchangedCandidates++;
    const status = freshLine ? "pronunciation-audio-candidate; listening pending" : previousLine ? "previous-audio-candidate; listening pending" : "retained-existing; retry pending";
    for (const [j, word] of line.words.entries()) words.push({ number: catalog.songs.indexOf(song) + 1, songId: song.id, title: song.title,
      line: i + 1, word: j + 1, text: word.text, reading: word.reading, start: word.start, end: word.end,
      lineStart: line.start, lineEnd: line.end, status, score: word.score ?? null,
      flags: (line.candidateFlags || []).join(";"), runId: line.wordAlignment?.runId || "" });
    if (unresolved.has(i)) pending.push({ number: catalog.songs.indexOf(song) + 1, songId: song.id, title: song.title,
      line: i + 1, text: line.text, start: line.start, end: line.end, skipped: Boolean(unresolved.get(i).skipped),
      reason: unresolved.get(i).reason, currentWordReady: valid, status: "pending; no new listening approval" });
  }
  assert.equal(fresh, entry?.alignedLines || 0);
  assert.equal(unchangedCandidates, oldEntry.alignedLines);
  assert.equal(unchangedCandidates + fresh + unresolved.size, draft.lines.length);
  previousCandidates += unchangedCandidates; result.lineApprovalsPreserved += passed;
  result.songs.push({ number: catalog.songs.indexOf(song) + 1, id: song.id, title: song.title, lines: draft.lines.length,
    additionalAligned: fresh, previousAligned: unchangedCandidates, totalAutomaticAligned: unchangedCandidates + fresh,
    needsReAlignment: unresolved.size, skippedMissingBounds: [...unresolved.values()].filter(line => line.skipped).length,
    currentWordReady: ready, words: draft.lines.reduce((n, line) => n + line.words.length, 0), preservedLineApprovals: passed,
    revision: current.revision });
  lines.push(...tableRows(song, draft));
  await fs.writeFile(path.join(directory, `${song.id}-final-draft.json`), JSON.stringify(draft, null, 2) + "\n");
}
for (const identity of beforeRecords.filter(record => !report.songs.some(song => song.id === record.id))) {
  const bytes = await fs.readFile(path.join(service.storage, `${identity.id}.json`));
  if (createHash("sha256").update(bytes).digest("hex") !== identity.sha256) result.unselectedDraftChangesDuringRun.push(identity.id);
}
result.summary = { songs: 17, lines: lines.length, pendingBefore: 119, analyzedThisRun: 117,
  additionalAligned: report.summary.alignedLines, additionalWords, totalAutomaticAligned: previousCandidates + report.summary.alignedLines,
  needsReAlignment: pending.length, skippedMissingBounds: pending.filter(line => line.skipped).length,
  currentWordReady: result.songs.reduce((n, song) => n + song.currentWordReady, 0), words: words.length };
assert.equal(lines.length, 629); assert.equal(previousCandidates, 510); assert.equal(result.lineApprovalsPreserved, 94);
assert.equal(result.summary.additionalAligned + pending.length, 119);
assert.deepEqual(pending.filter(line => line.skipped).map(line => [line.songId, line.line]), [["NineteenNinetyOne", 18], ["IrisOut", 44]]);
result.verifiedAt = new Date().toISOString();
for (const [name, rows] of [["songs", result.songs], ["all-words", words], ["all-lines", lines], ["pending-lines", pending]]) await fs.writeFile(path.join(directory, `${name}.csv`), csv(rows));
await fs.writeFile(path.join(directory, "result.json"), JSON.stringify(result, null, 2) + "\n");
const summary = `2026-12-02 待補字詞讀音對齊重試\n119 句待補中，117 句有完整起訖可重試，2 句缺少句尾維持待補。\n` +
  `新增 ${result.summary.additionalAligned} 句、${additionalWords} 個字／詞單位；待補由 119 句降至 ${pending.length} 句。\n` +
  `第 10–26 首累計 ${result.summary.totalAutomaticAligned}／629 句取得這兩輪的自動候選；目前逐字結構完整 ${result.summary.currentWordReady} 句。\n` +
  `先前 510 句候選、629 句起訖、原文、翻譯與註記、94 筆整句通過紀錄均保留。沒有新增人工聽校通過。\n`;
await fs.writeFile(path.join(directory, "summary.txt"), summary);
const table = ["| 編號 | 歌曲 | 本輪新增 | 累計自動候選 | 待補 |", "|---|---|---:|---:|---:|",
  ...result.songs.map(song => `| ${song.number} | 〈${song.title}〉 | ${song.additionalAligned} | ${song.totalAutomaticAligned}／${song.lines} | ${song.needsReAlignment} |`)].join("\n");
await fs.writeFile(path.join(directory, "README.md"), `# 待補字詞讀音對齊重試\n\n${summary.split("\n").slice(1).filter(Boolean).join("\n\n")}\n\n${table}\n\n` +
  `- [逐首統計](songs.csv) · [更新後逐字 CSV](all-words.csv) · [更新後逐句 CSV](all-lines.csv) · [待補清單](pending-lines.csv)\n` +
  `- [結果與保存版本](result.json) · [本輪模型報告](report.json) · [校對頁驗證](browser-qa.json) · [上一輪報告](../songs-10-26-word-alignment-2026-12-01/README.md)\n\n` +
  `以既有假名讀音分析相同原音，再依模型詞與讀音單位共有邊界映回原文；不拆分未測得的子詞、不平均分配、不修改句子起訖，也未降低分數門檻。無完整測量的句子保留原資料。〈1991〉第 18 句及〈IRIS OUT〉第 44 句缺少句尾，仍待補。\n\n` +
  `每首的 \`<歌曲 ID>-final-draft.json\` 是更新後的完整草稿。重新整理[本機校對頁](http://localhost:5176/)即可接續。瀏覽器驗證使用真實草稿的隔離副本及合成播放時鐘，不代表實際 YouTube 播放或人工聽校。\n`);
console.log(JSON.stringify({ ...result.summary, lineApprovalsPreserved: result.lineApprovalsPreserved, unselectedChanges: result.unselectedDraftChangesDuringRun }));
