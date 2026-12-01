import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { graders } from '../src/core/registry';
import '../src/graders';
import { decodePng, encodePng } from './helpers/png';

const RAMP = ['#2b0f1e', '#c9473f', '#ffd98a'];
const SPECS: Record<string, Record<string, unknown>> = {
  'canvas-size': { w: 8, h: 8 },
  'palette-subset': { colours: RAMP },
  'palette-count': { max: 3 },
  orphans: { max: 0 },
  'light-direction': { expected: 'top-left', tolerance: 45 },
  pillow: { maxScore: 0.4 },
};

describe('png helper', () => {
  it('round-trips pixels', () => {
    const img = { width: 2, height: 1, data: new Uint8ClampedArray([1, 2, 3, 255, 9, 8, 7, 0]) };
    expect(decodePng(encodePng(img))).toEqual(img);
  });
});

describe.each(Object.keys(SPECS))('grader %s fixtures', (id) => {
  for (const side of ['pass', 'fail'] as const) {
    const dir = `tests/fixtures/graders/${id}/${side}`;
    for (const f of readdirSync(dir)) {
      it(`${side}: ${f}`, () => {
        const res = graders.get(id)(decodePng(readFileSync(`${dir}/${f}`)), SPECS[id]!);
        expect(res.pass).toBe(side === 'pass');
        expect(res.messages.length).toBeGreaterThan(0);
      });
    }
  }
});

describe('grader details', () => {
  const load = (p: string) => decodePng(readFileSync(`tests/fixtures/graders/${p}.png`));
  it('canvas-size hints at scaled exports', () => {
    const r = graders.get('canvas-size')(load('canvas-size/fail/16x16-scaled'), { w: 8, h: 8 });
    expect(r.messages.join(' ')).toMatch(/scaled up 2×/);
  });
  it('orphans marks each orphan; max tolerates some', () => {
    const img = load('orphans/fail/two-orphans');
    const r = graders.get('orphans')(img, { max: 0 });
    expect(r.marks).toEqual([{ x: 2, y: 1, kind: 'orphan' }, { x: 3, y: 3, kind: 'orphan' }]);
    expect(graders.get('orphans')(img, { max: 2 }).pass).toBe(true);
  });
  it('palette-subset names the offending colour', () => {
    const r = graders.get('palette-subset')(load('palette-subset/fail/off-palette'), { colours: RAMP });
    expect(r.messages[0]).toContain('#12ab34');
  });
  it('palette-count supports min', () => {
    expect(graders.get('palette-count')(load('palette-count/pass/three'), { min: 4 }).pass).toBe(false);
  });
});
