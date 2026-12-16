// Batch the local review page's exact-range audio alignment without moving line bounds.
// Audio/models and permanent review backups remain outside the repository.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { buildCatalog, root } from "./lib/timing-review-catalog.mjs";
import { reviewedWordRanges } from "./lib/reviewed-word-ranges.mjs";
import { candidateFromAlignment } from "../tools/timing-review/alignment.js";
import { applyAlignedWords, csv, lineIssues, tableRows, validateDraft, wordSegments } from "../tools/timing-review/model.js";

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(name);
  if (index < 0) return fallback;
  if (!args[index + 1] || args[index + 1].startsWith("--")) throw new Error(`Missing ${name}`);
  return args[index + 1];
};
const write = args.includes("--write");
const skipInvalidLines = args.includes("--skip-invalid-lines");
const retryLowScore = args.includes("--retry-low-score");
const retryBackend = option("--retry-backend", "whisper-dynamic");
assert.ok(["whisper-dynamic", "whisper-reading"].includes(retryBackend), "Unsupported retry backend");
const retryReportPath = option("--retry-report", null);
const retryReport = retryReportPath ? JSON.parse(await fs.readFile(retryReportPath, "utf8")) : null;
if (retryReport) assert.equal(retryReport.format, "yonezu-reviewed-bounds-word-alignment-v1");
const selectedIds = option("--songs", "YellowGhost,Shunrai,Kanden,Flamingo,Lady").split(",");
const retryable = song => (song.unresolved || []).filter(item => !item.skipped && (retryLowScore || !item.reason.startsWith("Low average model score:")));
const ids = retryReport ? selectedIds.filter(id => retryable(retryReport.songs.find(song => song.id === id) || {}).length) : selectedIds;
assert.ok(ids.length, "No ranges need a structural retry");
assert.equal(new Set(ids).size, ids.length, "Duplicate song selection");
const base = new URL(option("--base", "http://localhost:5176/"));
assert.ok(base.protocol === "http:" && base.hostname === "localhost" && base.pathname === "/", "Local review service only");
const tools = path.resolve(process.env.YONEZU_ALIGNMENT_TOOLS || fileURLToPath(new URL("../.karaoke-qa-tools/", root)));
const audioRoot = path.resolve(process.env.YONEZU_AUDIO_WORK || fileURLToPath(new URL("../.yonezu-karaoke-tools/", root)));
const python = process.env.YONEZU_ALIGNMENT_PYTHON || path.join(tools, process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const runId = `batch-realign-${new Date().toISOString().replace(/[:.]/g, "-")}`;
const work = path.join(audioRoot, runId);
const output = path.resolve(option("--output", `artifacts/timing-review/${runId}`));
const request = async (route, options) => {
  const response = await fetch(new URL(route, base), options);
  const value = await response.json();
  if (!response.ok) throw new Error(`${response.status}: ${value.error || route}`);
  return value;
};
const shaFile = async file => {
  const hash = createHash("sha256");
  for await (const bytes of createReadStream(file)) hash.update(bytes);
  return hash.digest("hex");
};
const report = { format: "yonezu-reviewed-bounds-word-alignment-v1", runId, startedAt: new Date().toISOString(),
  method: "Known-text audio alignment inside the saved manual start/end of each line; no interpolation or line-bound changes",
  listeningPerformed: false, write, skipInvalidLines, retryBackend, retryLowScore, base: base.href, work, output, backup: null, state: "preparing", songs: [] };
await fs.mkdir(work, { recursive: true });
await fs.mkdir(output, { recursive: true });
const saveReport = () => fs.writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
const catalog = await buildCatalog();
const service = await request("api/catalog");
const plans = [];
// Validate and capture every selected draft before generating candidates or saving any change.
for (const id of ids) {
  const song = catalog.songs.find(song => song.id === id);
  assert.ok(song, `Unknown/hidden song: ${id}`);
  const data = await request(`api/song/${id}`);
  assert.equal(data.song.sourceFingerprint, song.sourceFingerprint, `${id}: restart stale review service`);
  assert.ok(data.draft && data.revision, `${id}: a saved manual draft is required`);
  const draft = validateDraft(data.draft, song);
  assert.equal(draft.mediaIdentity || draft.sourceReview?.mediaIdentity || "youtube", "youtube", `${id}: verify the saved local audio before batching`);
  const { eligibleIndexes, skipped } = reviewedWordRanges(draft.lines, song.candidates.duration);
  if (!skipInvalidLines) assert.deepEqual(skipped, [], `${id}: invalid manual bounds; complete them or explicitly skip pending lines`);
  const directory = path.join(audioRoot, id);
  const origin = JSON.parse(await fs.readFile(path.join(directory, "source-origin.json"), "utf8"));
  const receipt = JSON.parse(await fs.readFile(path.join(directory, "separation.json"), "utf8"));
  const originalHash = await shaFile(path.join(directory, "source.webm"));
  const wavHash = await shaFile(path.join(directory, "mix.wav"));
  assert.equal(origin.youtubeId, song.youtubeId);
  for (const hash of [origin.audioSha256, receipt.audioSha256, song.candidates.audioSha256]) assert.equal(hash, originalHash, `${id}: source audio`);
  for (const hash of [receipt.alignmentAudioSha256, song.candidates.alignmentAudioSha256]) assert.equal(hash, wavHash, `${id}: alignment audio`);
  assert.equal(receipt.start, 0, `${id}: untrimmed video clock`);
  assert.equal(await shaFile(fileURLToPath(new URL(song.sourceFile, root))), song.sourceSha256, `${id}: lyric source`);
  const record = JSON.parse(await fs.readFile(path.join(service.storage, `${id}.json`), "utf8"));
  assert.equal(record.revision, data.revision);
  assert.deepEqual(record.draft, draft, `${id}: migrated drafts must be saved before batching`);
  const previousEntry = retryReport?.songs.find(song => song.id === id);
  const retryIndexes = previousEntry ? new Set(retryable(previousEntry).map(item => item.line - 1)) : null;
  if (previousEntry) {
    const original = JSON.parse(await fs.readFile(path.join(retryReport.work, `${id}-before.json`), "utf8"));
    assert.equal(original.draft.sourceFingerprint, draft.sourceFingerprint);
    for (const index of retryIndexes) {
      assert.equal(draft.lines[index].start, original.draft.lines[index].start, `${id}: manual start changed since initial run`);
      assert.equal(draft.lines[index].end, original.draft.lines[index].end, `${id}: manual end changed since initial run`);
    }
  }
  plans.push({ song, draft, record, revision: data.revision, originalHash, wavHash, directory, candidates: new Map(), retryIndexes, previousEntry, eligibleIndexes, skipped });
  report.songs.push({ id, title: song.title, lines: draft.lines.length, originalRevision: data.revision,
    eligibleLines: eligibleIndexes.size, skipped,
    attemptedLines: retryIndexes ? [...retryIndexes].filter(index => eligibleIndexes.has(index)).length : eligibleIndexes.size,
    beforeWordReady: draft.lines.filter((line, i) => !lineIssues(line, draft.lines[i - 1], draft.lines[i + 1], "word").length).length,
    sourceAudioSha256: originalHash, alignmentAudioSha256: wavHash, state: "prepared" });
}
report.backup = path.join(service.storage, "before-word-alignment", runId);
await fs.mkdir(report.backup, { recursive: true });
for (const plan of plans) {
  await fs.writeFile(path.join(report.backup, `${plan.song.id}.json`), JSON.stringify(plan.record, null, 2) + "\n", { flag: "wx" });
  await fs.writeFile(path.join(work, `${plan.song.id}-before.json`), JSON.stringify(plan.record, null, 2) + "\n");
}
const makeJob = (plan, indexes) => ({ songId: plan.song.id, youtubeId: plan.song.youtubeId,
  sourceFingerprint: plan.song.sourceFingerprint, lrcFile: fileURLToPath(new URL(plan.song.sourceFile, root)),
  lrcSha256: plan.song.sourceSha256, lines: plan.draft.lines.filter(line => plan.eligibleIndexes.has(line.index) && (!indexes || indexes.has(line.index))).map(line => ({
    ...line, windowStart: line.start, windowEnd: line.end, ctcUnits: line.units,
    language: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(line.text) ? "ja" : "en",
  })) });
await fs.writeFile(path.join(work, "jobs.json"), JSON.stringify({ songs: plans.map(plan => makeJob(plan, plan.retryIndexes)) }, null, 2) + "\n");
await saveReport();
console.log(`PREPARED ${plans.length} songs / ${plans.reduce((n, p) => n + p.draft.lines.length, 0)} exact manual ranges`);
console.log(`REPORT ${output}`);
console.log(`BACKUP ${report.backup}`);
let whisperVerified = false;
async function runModel(plan, backend, indexes) {
  const job = makeJob(plan, indexes);
  if (!job.lines.length) return [];
  if (backend.startsWith("whisper") && !whisperVerified) {
    assert.equal(await shaFile(path.join(tools, "models/whisper/medium.pt")), "345ae4da62f9b3d59415adc60127b97c714f32e89e936602e85993674d08dcb1", "Local Whisper weights must be complete; downloads are disabled");
    whisperVerified = true;
  }
  const jobs = path.join(work, `${plan.song.id}-${backend}-jobs.json`);
  const dynamic = ["whisper-dynamic", "whisper-reading"].includes(backend);
  const dynamicOutput = path.join(work, `${plan.song.id}-${backend === "whisper-reading" ? "reading" : "dynamic"}`);
  const resultPath = dynamic ? path.join(dynamicOutput, `${plan.song.id}.json`) : path.join(work, `${plan.song.id}-${backend}.json`);
  await fs.writeFile(jobs, JSON.stringify({ songs: [job] }, null, 2) + "\n");
  console.log(`START ${plan.song.id} ${backend} ${job.lines.length} lines`);
  const log = await fs.open(path.join(work, `${plan.song.id}-${backend}.log`), "w");
  try {
    await new Promise((resolve, reject) => {
      const command = dynamic ? [fileURLToPath(new URL("./retry-reviewed-word-alignment.py", import.meta.url)),
        "--jobs", jobs, "--tools", tools, "--audio-work", audioRoot, "--output", dynamicOutput, ...(backend === "whisper-reading" ? ["--reading-text"] : [])]
        : [path.join(tools, "align.py"), plan.song.id, path.join(plan.directory, "mix.wav"), resultPath,
          "--jobs", jobs, "--cache", path.join(tools, "models"), "--backend", backend];
      const child = spawn(python, command,
      { windowsHide: true, env: { ...process.env, HF_HUB_OFFLINE: "1", TRANSFORMERS_OFFLINE: "1", PYTHONUTF8: "1", PYTHONUNBUFFERED: "1", PYTHONDONTWRITEBYTECODE: "1" } });
      let buffer = "";
      child.stdout.on("data", bytes => {
        void log.write(bytes);
        buffer += bytes.toString("utf8");
        const rows = buffer.split("\n"); buffer = rows.pop();
        for (const row of rows) {
          try { const progress = JSON.parse(row); if (Number.isInteger(progress.line) && progress.line % 5 === 0) console.log(`PROGRESS ${plan.song.id} ${backend} line ${progress.line + 1}`); } catch {}
        }
      });
      child.stderr.on("data", bytes => { void log.write(bytes); });
      child.once("error", reject);
      child.once("exit", code => code === 0 ? resolve() : reject(new Error(`${plan.song.id} ${backend}: model exit ${code}; see log`)));
    });
  } finally { await log.close(); }
  const raw = JSON.parse(await fs.readFile(resultPath, "utf8"));
  assert.equal(raw.audioSha256, plan.originalHash); assert.equal(raw.alignmentAudioSha256, plan.wavHash);
  const failures = [];
  for (const line of job.lines) {
    try {
      const result = raw.lines.find(result => result.index === line.index);
      assert.ok(result, "Model omitted line");
      const candidate = candidateFromAlignment(plan.song, line, { ...raw, lines: [result] }, backend, runId);
      const meanScore = candidate.words.reduce((n, word) => n + word.score, 0) / candidate.words.length;
      assert.ok(meanScore >= .15, `Low average model score: ${meanScore.toFixed(4)}`);
      plan.candidates.set(line.index, candidate);
    } catch (error) { failures.push({ line: line.index + 1, reason: error.message }); }
  }
  console.log(`DONE ${plan.song.id} ${backend}: ${plan.candidates.size}/${plan.draft.lines.length} valid candidates`);
  return failures;
}
try {
  for (const plan of plans) {
    const entry = report.songs.find(song => song.id === plan.song.id);
    report.state = "aligning";
    if (plan.retryIndexes) {
      entry.state = retryBackend; entry.retryOf = retryReport.runId; await saveReport();
      entry.unresolved = [...plan.previousEntry.unresolved.filter(item => !plan.retryIndexes.has(item.line - 1)),
        ...await runModel(plan, retryBackend, plan.retryIndexes)];
    } else {
      entry.state = "ctc"; await saveReport();
      entry.ctcFailures = await runModel(plan, "ctc");
      if (entry.ctcFailures.length) {
        entry.state = "whisper-fallback"; await saveReport();
        try { entry.unresolved = await runModel(plan, "whisper", new Set(entry.ctcFailures.map(item => item.line - 1))); }
        catch (error) { entry.fallbackError = error.message; entry.unresolved = entry.ctcFailures; }
      } else entry.unresolved = [];
      const remaining = retryable(entry);
      if (remaining.length) {
        entry.state = "whisper-dynamic"; await saveReport();
        try {
          const failed = await runModel(plan, "whisper-dynamic", new Set(remaining.map(item => item.line - 1)));
          entry.unresolved = [...entry.unresolved.filter(item => !remaining.some(retry => retry.line === item.line)), ...failed];
        } catch (error) { entry.dynamicRetryError = error.message; }
      }
    }
    entry.unresolved = [...entry.unresolved.filter(item => !item.skipped), ...plan.skipped];
    const draft = structuredClone(plan.draft);
    for (const [index, candidate] of plan.candidates) assert.ok(applyAlignedWords(draft.lines[index], candidate, draft.lines[index - 1], draft.lines[index + 1]));
    validateDraft(draft, plan.song);
    for (const [i, line] of draft.lines.entries()) {
      const before = plan.draft.lines[i];
      assert.equal(line.start, before.start); assert.equal(line.end, before.end);
      for (const key of ["text", "translation", "sourceStart", "sourceEnd", "baselineStart", "baselineEnd", "units"]) assert.deepEqual(line[key], before[key]);
      assert.equal(line.review.note, before.review.note);
      if (before.review.status === "passed" && before.review.level === "line") {
        for (const key of Object.keys(before.review).filter(key => key !== "timingSignature")) assert.deepEqual(line.review[key], before.review[key]);
      }
      if (plan.candidates.has(i)) { assert.deepEqual(lineIssues(line, draft.lines[i - 1], draft.lines[i + 1], "word"), []); assert.equal(wordSegments(line).map(segment => segment.text).join(""), line.text); }
    }
    entry.alignedLines = plan.candidates.size;
    entry.afterWordReady = draft.lines.filter((line, i) => !lineIssues(line, draft.lines[i - 1], draft.lines[i + 1], "word").length).length;
    entry.words = draft.lines.reduce((n, line) => n + line.words.length, 0);
    entry.boundsUnchanged = true; entry.lineApprovalsPreserved = true;
    await fs.writeFile(path.join(output, `${plan.song.id}-candidates.json`), JSON.stringify({ songId: plan.song.id,
      sourceFingerprint: plan.song.sourceFingerprint, originalRevision: plan.revision, status: "unreviewed", lines: [...plan.candidates.values()] }, null, 2) + "\n");
    await fs.writeFile(path.join(output, `${plan.song.id}-draft.json`), JSON.stringify(draft, null, 2) + "\n");
    if (write && plan.candidates.size) {
      const latest = await request(`api/song/${plan.song.id}`);
      assert.equal(latest.revision, plan.revision, `${plan.song.id}: newer manual edit; generated candidates retained, draft not overwritten`);
      const result = await request(`api/song/${plan.song.id}`, { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision: plan.revision, draft }) });
      const readback = await request(`api/song/${plan.song.id}`);
      assert.equal(readback.revision, result.revision); assert.deepEqual(readback.draft, draft);
      entry.savedRevision = result.revision; entry.state = "saved";
      console.log(`SAVED ${plan.song.id}: ${entry.alignedLines}/${entry.lines} aligned; manual bounds unchanged`);
    } else entry.state = write ? "no-valid-candidates" : "preview";
    const rows = draft.lines.flatMap(line => line.words.map((word, index) => ({ songId: plan.song.id, title: plan.song.title,
      line: line.index + 1, word: index + 1, text: word.text, reading: word.reading, start: word.start, end: word.end,
      lineStart: line.start, lineEnd: line.end, status: plan.candidates.has(line.index) ? "automatic-candidate; listening pending" : "unchanged",
      flags: (line.candidateFlags || []).join(";"), score: word.score ?? null })));
    await fs.writeFile(path.join(output, `${plan.song.id}-words.csv`), csv(rows));
    await fs.writeFile(path.join(output, `${plan.song.id}-lines.csv`), csv(tableRows(plan.song, draft)));
    await saveReport();
  }
  report.state = report.songs.some(song => song.unresolved.length) ? "complete-with-pending-lines" : "complete";
  report.finishedAt = new Date().toISOString();
  report.summary = { songs: plans.length, lines: plans.reduce((n, p) => n + p.draft.lines.length, 0),
    eligibleLines: plans.reduce((n, p) => n + p.eligibleIndexes.size, 0), skippedLines: plans.reduce((n, p) => n + p.skipped.length, 0),
    attemptedLines: report.songs.reduce((n, song) => n + song.attemptedLines, 0),
    alignedLines: report.songs.reduce((n, s) => n + s.alignedLines, 0), unresolvedLines: report.songs.reduce((n, s) => n + s.unresolved.length, 0) };
  await saveReport();
  console.log(JSON.stringify(report.summary));
} catch (error) {
  report.state = "interrupted"; report.error = error.message; await saveReport(); throw error;
}
