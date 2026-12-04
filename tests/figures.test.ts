import { describe, expect, it } from 'vitest';
import { bundledLessons } from '../src/core/content-bundle';
import { parseLesson, parseLooseValue } from '../src/core/markdown';
import '../src/generators';
import { screenshotUrl } from '../src/render/screenshots';
import { renderImage } from '../src/render/image-ref';

describe('parseLooseValue', () => {
  it('reads numbers, booleans, words, quoted strings, nested lists and maps', () => {
    expect(parseLooseValue('{ runs: [3, 3, 5], steep: true, form: sphere, n: -1.5 }')).toEqual({ runs: [3, 3, 5], steep: true, form: 'sphere', n: -1.5 });
    expect(parseLooseValue('{ pixels: [[0,0],[1,1]], art: ["xx.", \'x..\'] }')).toEqual({ pixels: [[0, 0], [1, 1]], art: ['xx.', 'x..'] });
    expect(parseLooseValue('{}')).toEqual({});
    expect(parseLooseValue('{ colours: ["#2a2f45", "#f2d16b"], ratio: "2" }')).toEqual({ colours: ['#2a2f45', '#f2d16b'], ratio: '2' });
  });
  it('rejects broken input with an error', () => {
    for (const bad of ['{ a: [1, 2 }', '{ a 1 }', '{ a: "x }', '{ a: 1 } extra', '{ : 1 }']) expect(() => parseLooseValue(bad), bad).toThrow();
  });
});

describe('figure blocks', () => {
  const md = '---\nid: t\ntitle: T\n---\nIntro.\n\n```figure\nrenderer: lines-figure\nparams: { runs: [3, 3, 3] }\ncaption: A **3:1** line.\nscale: 6\n---\nrenderer: lines-figure\nparams: { ratio: 2, length: 12 }\n```\n\nAfter.';
  it('parses one or several pictures with captions and scale', () => {
    const b = parseLesson(md).blocks.find((x) => x.kind === 'figure');
    expect(b).toEqual({ kind: 'figure', items: [
      { renderer: 'lines-figure', params: { runs: [3, 3, 3] }, caption: 'A **3:1** line.', scale: 6 },
      { renderer: 'lines-figure', params: { ratio: 2, length: 12 } },
    ] });
    expect(parseLesson(md).blocks.map((x) => x.kind)).toEqual(['paragraph', 'figure', 'paragraph']);
  });
  it('errors on a figure without a renderer or with bad params', () => {
    expect(() => parseLesson('```figure\nparams: { a: 1 }\n```')).toThrow(/renderer/);
    expect(() => parseLesson('```figure\nrenderer: x\nparams: [1]\n```')).toThrow(/params/);
    expect(() => parseLesson('```figure\n```')).toThrow(/empty/);
  });
});

describe('every figure in every lesson', () => {
  it('names a registered renderer and renders a non-empty image', () => {
    let n = 0;
    for (const l of bundledLessons()) {
      for (const b of parseLesson(l.raw).blocks) {
        if (b.kind !== 'figure') continue;
        for (const it of b.items) {
          if (it.renderer === 'screenshot') {
            expect(screenshotUrl(String(it.params.file)), `${l.path}: screenshot ${String(it.params.file)} must exist in content/screenshots/`).toBeTruthy();
            expect(String(it.params.alt ?? ''), `${l.path}: a screenshot needs alt text`).not.toBe('');
          } else {
            const img = renderImage({ renderer: it.renderer, params: it.params });
            expect(img.width, `${l.moduleId}/${l.path}: ${it.renderer}`).toBeGreaterThan(0);
          }
          if (it.scale !== undefined) expect(Number.isInteger(it.scale) && it.scale >= 1, `${l.path}: scale`).toBe(true);
          expect(it.caption, `${l.moduleId}/${l.path}: every figure needs a caption`).toBeTruthy();
          n++;
        }
      }
    }
    console.log(`${n} lesson figures render`);
  });
});

describe('table blocks', () => {
  it('parses a header, a separator and rows, padding short rows', () => {
    const b = parseLesson('---\nid: t\ntitle: T\n---\nBefore.\n\n| Step | Hue | Why |\n|---|---|---|\n| **Shadow** | +20 | blue |\n| Light | -30 |\n\nAfter.').blocks;
    expect(b.find((x) => x.kind === 'table')).toEqual({ kind: 'table', head: ['Step', 'Hue', 'Why'], rows: [['**Shadow**', '+20', 'blue'], ['Light', '-30', '']] });
    expect(b.map((x) => x.kind)).toEqual(['paragraph', 'table', 'paragraph']);
  });
  it('rejects a table with no separator row', () => {
    expect(() => parseLesson('| a | b |\n| c | d |')).toThrow(/separator/);
  });
});
