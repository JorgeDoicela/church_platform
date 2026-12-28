import { describe, expect, it } from 'vitest';
import { buildHighlightSegments, normalizeSearchText } from './search-highlight.utils';

describe('search-highlight.utils', () => {
  it('normalizes Spanish diacritics and case', () => {
    expect(normalizeSearchText('Oración y Predicación en Éfeso')).toBe('oracion y predicacion en efeso');
  });

  it('highlights matches ignoring accents while preserving original characters', () => {
    const segments = buildHighlightSegments('La Oración Eficaz del Justo', 'oracion');

    expect(segments).toEqual([
      { text: 'La ', matched: false },
      { text: 'Oración', matched: true },
      { text: ' Eficaz del Justo', matched: false }
    ]);
  });

  it('returns plain text when query is shorter than 2 characters', () => {
    expect(buildHighlightSegments('Romanos 8', 'r')).toEqual([{ text: 'Romanos 8', matched: false }]);
  });

  it('merges overlapping token ranges cleanly', () => {
    const segments = buildHighlightSegments('Sermones de Romanos', 'rom romanos');

    expect(segments).toEqual([
      { text: 'Sermones de ', matched: false },
      { text: 'Romanos', matched: true }
    ]);
  });
});
