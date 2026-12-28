export type MarkdownInlineToken =
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'strong'; readonly text: string }
  | { readonly type: 'em'; readonly text: string }
  | { readonly type: 'code'; readonly text: string }
  | { readonly type: 'link'; readonly text: string; readonly href: string; readonly isInternal: boolean };

export type MarkdownBlock =
  | { readonly type: 'heading'; readonly level: 1 | 2 | 3; readonly inlines: readonly MarkdownInlineToken[] }
  | { readonly type: 'paragraph'; readonly inlines: readonly MarkdownInlineToken[] }
  | { readonly type: 'ul'; readonly items: readonly (readonly MarkdownInlineToken[])[] }
  | { readonly type: 'ol'; readonly items: readonly (readonly MarkdownInlineToken[])[] }
  | { readonly type: 'blockquote'; readonly inlines: readonly MarkdownInlineToken[] }
  | {
      readonly type: 'table';
      readonly headers: readonly (readonly MarkdownInlineToken[])[];
      readonly rows: readonly (readonly (readonly MarkdownInlineToken[])[])[];
    };

const INLINE_PATTERN =
  /(\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|__([^_]+)__|`([^`]+)`|\*([^*\n]+)\*|(https?:\/\/[^\s<>()]+)|(?<![\w/])(\/(?:visitanos|envivo|sermones)(?:\/[a-z0-9-]+)?))/gi;

const TABLE_SEPARATOR_PATTERN = /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/;

export function parseMarkdown(source: string): readonly MarkdownBlock[] {
  if (!source || !source.trim()) {
    return [];
  }

  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const rawLine = lines[index];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      index++;
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, inlines: parseInlines(headingMatch[2].trim()) });
      index++;
      continue;
    }

    // Table (header + separator + rows)
    if (
      trimmed.includes('|') &&
      index + 1 < lines.length &&
      TABLE_SEPARATOR_PATTERN.test(lines[index + 1])
    ) {
      const headers = splitTableRow(trimmed).map(parseInlines);
      index += 2;
      const rows: (readonly MarkdownInlineToken[])[][] = [];
      while (index < lines.length) {
        const rowLine = lines[index].trim();
        if (!rowLine || !rowLine.includes('|')) {
          break;
        }
        rows.push(splitTableRow(rowLine).map(parseInlines));
        index++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: (readonly MarkdownInlineToken[])[] = [];
      while (index < lines.length) {
        const match = /^[-*•]\s+(.+)$/.exec(lines[index].trim());
        if (!match) {
          break;
        }
        items.push(parseInlines(match[1].trim()));
        index++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: (readonly MarkdownInlineToken[])[] = [];
      while (index < lines.length) {
        const match = /^\d+\.\s+(.+)$/.exec(lines[index].trim());
        if (!match) {
          break;
        }
        items.push(parseInlines(match[1].trim()));
        index++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith('>')) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/, ''));
        index++;
      }
      blocks.push({ type: 'blockquote', inlines: parseInlines(quoteLines.join(' ').trim()) });
      continue;
    }

    // Paragraph (coalesce contiguous plain lines)
    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const candidate = lines[index].trim();
      if (
        !candidate ||
        /^#{1,3}\s+/.test(candidate) ||
        /^[-*•]\s+/.test(candidate) ||
        /^\d+\.\s+/.test(candidate) ||
        candidate.startsWith('>') ||
        (candidate.includes('|') &&
          index + 1 < lines.length &&
          TABLE_SEPARATOR_PATTERN.test(lines[index + 1]))
      ) {
        break;
      }
      paragraphLines.push(candidate);
      index++;
    }

    if (paragraphLines.length > 0) {
      blocks.push({ type: 'paragraph', inlines: parseInlines(paragraphLines.join('\n')) });
    }
  }

  return blocks;
}

export function parseInlines(text: string): readonly MarkdownInlineToken[] {
  const tokens: MarkdownInlineToken[] = [];
  INLINE_PATTERN.lastIndex = 0;
  let lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', text: text.slice(lastIndex, match.index) });
    }

    const [, , linkLabel, linkHref, boldStar, boldUnder, codeText, italicText, rawUrl, internalRoute] = match;

    if (linkLabel && linkHref) {
      const safe = sanitizeHref(linkHref);
      if (safe) {
        tokens.push({ type: 'link', text: linkLabel, href: safe.href, isInternal: safe.isInternal });
      } else {
        tokens.push({ type: 'text', text: linkLabel });
      }
    } else if (boldStar || boldUnder) {
      tokens.push({ type: 'strong', text: boldStar ?? boldUnder });
    } else if (codeText) {
      tokens.push({ type: 'code', text: codeText });
    } else if (italicText) {
      tokens.push({ type: 'em', text: italicText });
    } else if (rawUrl) {
      const cleaned = rawUrl.replace(/[.,;:!?]+$/, '');
      const trailing = rawUrl.slice(cleaned.length);
      const safe = sanitizeHref(cleaned);
      if (safe) {
        tokens.push({ type: 'link', text: cleaned, href: safe.href, isInternal: safe.isInternal });
      } else {
        tokens.push({ type: 'text', text: cleaned });
      }
      if (trailing) {
        tokens.push({ type: 'text', text: trailing });
      }
    } else if (internalRoute) {
      tokens.push({ type: 'link', text: internalRoute, href: internalRoute, isInternal: true });
    }

    lastIndex = INLINE_PATTERN.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', text: text.slice(lastIndex) });
  }

  return tokens;
}

function splitTableRow(line: string): string[] {
  return line
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function sanitizeHref(raw: string): { href: string; isInternal: boolean } | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { href: trimmed, isInternal: true };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { href: parsed.toString(), isInternal: false };
    }
  } catch {
    return null;
  }

  return null;
}
