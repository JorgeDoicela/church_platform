import { parseInlines, parseMarkdown } from './markdown-parser.util';

describe('markdown-parser.util', () => {
  it('parses headings, bold text, bullet lists, and internal routes safely', () => {
    const input = [
      '## Horarios de reunión',
      '',
      '- **Domingo:** 08:00 y 11:00',
      '- Más detalles en /visitanos'
    ].join('\n');

    const blocks = parseMarkdown(input);
    expect(blocks.length).toBe(2);
    expect(blocks[0].type).toBe('heading');
    expect(blocks[1].type).toBe('ul');

    if (blocks[1].type === 'ul') {
      expect(blocks[1].items.length).toBe(2);
      expect(blocks[1].items[0][0]).toEqual({ type: 'strong', text: 'Domingo:' });
      expect(blocks[1].items[1].some((t) => t.type === 'link' && t.href === '/visitanos' && t.isInternal)).toBe(true);
    }
  });

  it('parses GFM tables into structured header and body cells', () => {
    const input = [
      '| Día | Hora |',
      '| --- | --- |',
      '| **Domingo** | 08:00 |'
    ].join('\n');

    const blocks = parseMarkdown(input);
    expect(blocks.length).toBe(1);
    expect(blocks[0].type).toBe('table');
    if (blocks[0].type === 'table') {
      expect(blocks[0].headers.length).toBe(2);
      expect(blocks[0].rows.length).toBe(1);
      expect(blocks[0].rows[0][0][0]).toEqual({ type: 'strong', text: 'Domingo' });
    }
  });

  it('strips unsafe javascript: protocols from links to prevent XSS', () => {
    const tokens = parseInlines('Haz clic [aquí](javascript:alert(1)) o en [Google](https://maps.app.goo.gl/test)');
    const links = tokens.filter((t) => t.type === 'link');
    expect(links.length).toBe(1);
    expect(links[0]).toEqual({
      type: 'link',
      text: 'Google',
      href: 'https://maps.app.goo.gl/test',
      isInternal: false
    });
  });
});
