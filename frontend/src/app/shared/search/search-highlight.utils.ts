import { HighlightSegment } from './global-search.models';

/**
 * Removes combining diacritical marks so accented Spanish text matches
 * plain ASCII queries reliably (e.g. "oracion" matches "oración").
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Splits `text` into plain and matched segments for safe Angular template rendering
 * without `innerHTML`, preserving original casing and diacritics.
 */
export function buildHighlightSegments(text: string, rawQuery: string): readonly HighlightSegment[] {
  if (!text) {
    return [];
  }

  const trimmedQuery = rawQuery.trim();
  if (trimmedQuery.length < 2) {
    return [{ text, matched: false }];
  }

  const tokens = Array.from(
    new Set(
      normalizeSearchText(trimmedQuery)
        .split(/\s+/)
        .filter((token) => token.length >= 2)
    )
  );

  if (tokens.length === 0) {
    return [{ text, matched: false }];
  }

  // Build normalized string with index mapping back to original code-unit offsets.
  const chars = Array.from(text);
  let normalized = '';
  const charStartOffsets: number[] = [];
  let rawOffset = 0;

  for (const ch of chars) {
    const folded = normalizeSearchText(ch);
    for (let i = 0; i < folded.length; i++) {
      charStartOffsets.push(rawOffset);
    }
    normalized += folded;
    rawOffset += ch.length;
  }

  const ranges: Array<{ start: number; end: number }> = [];

  for (const token of tokens) {
    let searchFrom = 0;
    while (searchFrom < normalized.length) {
      const idx = normalized.indexOf(token, searchFrom);
      if (idx === -1) {
        break;
      }
      const startOffset = charStartOffsets[idx];
      const endNormIndex = idx + token.length;
      const endOffset = endNormIndex < charStartOffsets.length ? charStartOffsets[endNormIndex] : text.length;
      if (endOffset > startOffset) {
        ranges.push({ start: startOffset, end: endOffset });
      }
      searchFrom = idx + token.length;
    }
  }

  if (ranges.length === 0) {
    return [{ text, matched: false }];
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  const merged: Array<{ start: number; end: number }> = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (!last || range.start > last.end) {
      merged.push({ ...range });
    } else if (range.end > last.end) {
      last.end = range.end;
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const range of merged) {
    if (range.start > cursor) {
      segments.push({ text: text.slice(cursor, range.start), matched: false });
    }
    segments.push({ text: text.slice(range.start, range.end), matched: true });
    cursor = range.end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), matched: false });
  }

  return segments;
}
