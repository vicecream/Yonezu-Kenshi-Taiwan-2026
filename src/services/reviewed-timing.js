// Pure playback projection. The authoring catalog keeps its original baseline.
export const timingText = text => String(text).normalize("NFKC").replace(/[\p{P}\p{Z}\s]/gu, "");
const isTime = value => typeof value === "number" && Number.isFinite(value) && value >= 0;

export function applyReviewedTiming(song, profile) {
  if (!profile || profile.id !== song.id || profile.youtubeId !== song.youtubeId
    || profile.lines.length !== song.lyrics.length) return song;
  if (profile.lines.some((line, index) => line.text !== song.lyrics[index].jp
    || !isTime(line.start) || (index && line.start < profile.lines[index - 1].start)
    || (line.end !== null && (!isTime(line.end) || line.end <= line.start)))) return song;
  return { ...song, reviewedKaraoke: profile,
    lyrics: song.lyrics.map((line, index) => ({ ...line,
      time: profile.lines[index].start, endTime: profile.lines[index].end })) };
}

// An indivisible ruby or displayed word may span several measured units.
// Use their real interval union, never divide or interpolate a word's clock.
export function mapReviewedUnits(texts, words) {
  const source = texts.map(timingText);
  const measured = (words || []).map(word => ({ ...word, key: timingText(word.text) }));
  if (!measured.length || source.join("") !== measured.map(word => word.key).join("")) return texts.map(() => null);
  let cursor = 0;
  const spans = measured.map(word => {
    const start = cursor;
    cursor += word.key.length;
    return { ...word, from: start, to: cursor };
  });
  cursor = 0;
  return source.map(text => {
    const from = cursor;
    cursor += text.length;
    const hits = spans.filter(word => word.to > from && word.from < cursor);
    if (!text || !hits.length || hits.some(word => !isTime(word.start) || !isTime(word.end) || word.end <= word.start)) return null;
    return { start: Math.min(...hits.map(word => word.start)), end: Math.max(...hits.map(word => word.end)) };
  });
}

export function measuredProgress(time, start, end) {
  if (!isTime(time) || !isTime(start) || !isTime(end) || end <= start) return { fill: 0, current: false, sung: false };
  return { fill: Math.max(0, Math.min(1, (time - start) / (end - start))),
    current: time >= start && time < end, sung: time >= end };
}
