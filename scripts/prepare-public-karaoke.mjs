// Publish only playback fields; keep editor notes and attestations in the backup.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { buildCatalog } from "./lib/timing-review-catalog.mjs";
import { isTime, lineIssues, validateDraft } from "../tools/timing-review/model.js";

const root = new URL("../", import.meta.url);
const manifest = JSON.parse(await fs.readFile(new URL("lyrics/timing-review/current/manifest.json", root), "utf8"));
const catalog = await buildCatalog();
const songs = [];
for (const song of catalog.songs) {
  const entry = manifest.songs.find(item => item.id === song.id);
  assert.ok(entry, `${song.id}: backup missing`);
  const bytes = await fs.readFile(new URL(`lyrics/timing-review/current/${entry.draftFile}`, root));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), entry.draftSha256);
  const draft = validateDraft(JSON.parse(bytes), song);
  const lines = draft.lines.map((line, index) => {
    assert.ok(isTime(line.start) && (!index || line.start >= draft.lines[index - 1].start), `${song.id}:${index + 1}: unsafe start`);
    const end = isTime(line.end) && line.end > line.start ? line.end : null;
    const ready = line.review.status !== "needs-fix"
      && !lineIssues(line, draft.lines[index - 1], draft.lines[index + 1], "word").length;
    return { text: line.text, start: line.start, end,
      words: ready ? line.words.map(({ text, reading, start, end }) => ({ text, reading, start, end })) : null,
      wordReviewed: ready && line.review.status === "passed" && line.review.level === "word" };
  });
  songs.push({ id: song.id, youtubeId: song.youtubeId, lines });
}
const data = { format: "yonezu-public-karaoke-v1", snapshotAt: manifest.exportedAt, songs };
const output = new URL("src/generated/review-timing.json", root);
const bytes = JSON.stringify(data) + "\n";
if (process.argv.includes("--check")) assert.equal(await fs.readFile(output, "utf8"), bytes, "Public karaoke snapshot is stale; run npm run timing:publish");
else {
  await fs.mkdir(new URL("src/generated/", root), { recursive: true });
  await fs.writeFile(output, bytes);
}
const lines = songs.flatMap(song => song.lines);
console.log(`Public karaoke: ${songs.length} songs / ${lines.length} lines / ${lines.filter(line => line.words).length} word-timed lines; ${Buffer.byteLength(bytes)} bytes`);
