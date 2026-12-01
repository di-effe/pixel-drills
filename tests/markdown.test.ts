import { describe, expect, it } from 'vitest';
import { parseFlowMap, parseLesson } from '../src/core/markdown';

const sample = `---
id: one-light
title: "One light, everywhere"
---
## Reading the light {#reading}
Brightest pixels face the *light*.
Second line of the same paragraph.

- one
- two
  continued
1. first
2. second

> a quote

\`\`\`demo
widget: light-stage
params: { shape: sphere, interactive: true, dir: 7, tones: [a, b] }   # trailing comment
\`\`\`

\`\`\`ts
const x = 1;
\`\`\`
### No explicit anchor
`;

describe('parseLesson', () => {
  const l = parseLesson(sample);
  it('reads front matter', () => expect(l.meta).toEqual({ id: 'one-light', title: 'One light, everywhere' }));
  it('headings carry explicit or generated anchors', () => {
    expect(l.blocks[0]).toEqual({ kind: 'heading', level: 2, text: 'Reading the light', anchor: 'reading' });
    expect(l.blocks.at(-1)).toEqual({ kind: 'heading', level: 3, text: 'No explicit anchor', anchor: 'no-explicit-anchor' });
  });
  it('joins paragraph lines and splits lists by kind', () => {
    expect(l.blocks[1]).toEqual({ kind: 'paragraph', text: 'Brightest pixels face the *light*. Second line of the same paragraph.' });
    expect(l.blocks[2]).toEqual({ kind: 'list', ordered: false, items: ['one', 'two continued'] });
    expect(l.blocks[3]).toEqual({ kind: 'list', ordered: true, items: ['first', 'second'] });
    expect(l.blocks[4]).toEqual({ kind: 'quote', text: 'a quote' });
  });
  it('parses demo blocks and keeps other fences as code', () => {
    expect(l.blocks[5]).toEqual({ kind: 'demo', widget: 'light-stage', params: { shape: 'sphere', interactive: true, dir: 7, tones: ['a', 'b'] } });
    expect(l.blocks[6]).toEqual({ kind: 'code', lang: 'ts', text: 'const x = 1;' });
  });
  it('rejects a demo without a widget', () => {
    expect(() => parseLesson('```demo\nparams: { a: 1 }\n```')).toThrow(/widget/);
  });
});

describe('parseFlowMap', () => {
  it('handles numbers, booleans, quotes and commas inside lists', () => {
    expect(parseFlowMap('{ a: 1.5, b: false, c: "x, y", d: [1, 2] }')).toEqual({ a: 1.5, b: false, c: 'x, y', d: [1, 2] });
  });
});
