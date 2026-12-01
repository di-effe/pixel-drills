/** `npx tsx tools/make-grader-fixtures.ts` rewrites tests/fixtures/graders/<id>/pass|fail/*.png (tiny ASCII-drawn images). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePng } from '../tests/helpers/png';

const COL: Record<string, string> = { a: '#2b0f1e', b: '#c9473f', c: '#ffd98a', x: '#12ab34' };
function draw(rows: string[]) {
  const h = rows.length, w = rows[0]!.length, data = new Uint8ClampedArray(w * h * 4);
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    const hex = COL[ch]!, i = (y * w + x) * 4;
    data.set([1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)).concat(255), i);
  }));
  return { width: w, height: h, data };
}
const fixtures: Record<string, Record<string, string[]>> = {
  'canvas-size/pass/8x8': { f: Array(8).fill('aaaaaaaa') },
  'canvas-size/fail/16x16-scaled': { f: Array(16).fill('aaaaaaaaaaaaaaaa') },
  'palette-subset/pass/ramp': { f: ['aabb', 'bbcc', 'cc..', '....'] },
  'palette-subset/fail/off-palette': { f: ['aabb', 'bbxx', 'cc..', '....'] },
  'palette-count/pass/three': { f: ['aabb', 'bbcc', 'cc..', '....'] },
  'palette-count/fail/four': { f: ['aabb', 'bbcc', 'ccxx', '....'] },
  'orphans/pass/clean': { f: ['aaaa', 'abba', 'abba', 'aaaa'] },
  'orphans/fail/two-orphans': { f: ['aaaa', 'aaca', 'aaaa', 'aaab'] },
};
for (const [path, { f }] of Object.entries(fixtures)) {
  const [id, side, name] = path.split('/');
  const dir = `tests/fixtures/graders/${id}/${side}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${name}.png`, encodePng(draw(f!)));
}
