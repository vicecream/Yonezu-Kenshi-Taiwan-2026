import { lineIssues } from "../../tools/timing-review/model.js";

// Only measured, complete manual ranges can be sent to an audio aligner.
// Pending lines remain unchanged and are listed in the batch report.
export function reviewedWordRanges(lines, duration) {
  if (!Number.isFinite(duration) || duration <= 0) throw new Error("Verified source audio duration is required");
  const eligibleIndexes = new Set();
  const skipped = [];
  for (const [index, line] of lines.entries()) {
    const reasons = lineIssues(line, lines[index - 1], lines[index + 1]);
    if (line.start > duration || line.end > duration) reasons.push("Manual range outside source audio");
    if (reasons.length) skipped.push({ line: index + 1, reason: reasons.join("; "), skipped: true });
    else eligibleIndexes.add(index);
  }
  return { eligibleIndexes, skipped };
}
