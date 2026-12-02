/** `npx tsx tools/make-grader-fixtures.ts` rewrites tests/fixtures/graders/<id>/pass|fail/*.png (tiny ASCII-drawn images). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { encodePng } from '../tests/helpers/png';
import { rampFromHex } from '../src/render/ramp';
import { shade, sphereForm, type ShadingError } from '../src/render/shading';

const COL: Record<string, string> = { a: '#2b0f1e', g: '#000000', h: '#555555', i: '#aaaaaa', j: '#ffffff', m: '#5a5a5a', n: '#ff0000', b: '#c9473f', c: '#ffd98a', x: '#12ab34', p: '#3b1f5e', q: '#a13c6e', r: '#e8774a', s: '#f5d36a', u: '#331a0d', v: '#663319', w: '#994c26', k: '#cc6633', y: '#a3c93a' };
function draw(rows: string[]) {
  const h = rows.length, w = rows[0]!.length, data = new Uint8ClampedArray(w * h * 4);
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    const hex = COL[ch]!, i = (y * w + x) * 4;
    data.set([1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)).concat(255), i);
  }));
  return { width: w, height: h, data };
}
/** Rows of a descending 1-px line made of the given run lengths ('a' pixels on transparency). */
function lineRows(runs: number[]): string[] {
  const w = runs.reduce((a, b) => a + b, 0);
  let x = 0;
  return runs.map((n) => { const row = '.'.repeat(x) + 'a'.repeat(n) + '.'.repeat(w - x - n); x += n; return row; });
}
const disc = (d: number, ex = 2) => { const r = d / 2; return Array.from({ length: d }, (_, y) => [...Array(d)].map((_, x) => (Math.abs(x + .5 - r) ** ex + Math.abs(y + .5 - r) ** ex <= r ** ex ? 'a' : '.')).join('')); };
/** Nearest-neighbour resize of ASCII rows by any factor (the fractional case gives uneven pixels). */
const resize = (rows: string[], f: number) => { const w = Math.round(rows[0]!.length * f), h = Math.round(rows.length * f); return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => rows[Math.floor((y + 0.5) * rows.length / h)]![Math.floor((x + 0.5) * rows[0]!.length / w)]).join('')); };
const HEART = ['.aa.aa.', 'abbabba', 'abbbbba', '.abbba.', '..aba..', '...a...'];
const fixtures: Record<string, Record<string, string[]>> = {
  'integer-scale/pass/heart-3x': { f: resize(HEART, 3) },
  // a 2.5x resize (18x15), padded with transparency to 21x18 so the size divides by 3 and only the uneven pixels fail
  'integer-scale/fail/heart-2.5x-padded': { f: resize(HEART, 2.5).map((r) => r.padEnd(21, '.')).concat(Array(3).fill('.'.repeat(21))) },
  // a clean 3x export, then one block edge blended with a mid colour (what smoothing does along every edge)
  'integer-scale/fail/blended-edge': { f: resize(HEART, 3).map((r, y) => (y === 4 ? r.slice(0, 3) + 'c' + r.slice(4) : r)) },
  'value-spread/pass/four-greys': { f: ['ghij'] },
  'value-spread/fail/too-close': { f: ['ghmj'] },
  'value-spread/fail/has-hue': { f: ['ghnj'] },
  // fill 'b' with a 1-px outline 'a'; the pass outline steps diagonally, the fail one has an L-corner on the left
  'outline-clean/pass/diamond': { f: ['...aa...', '..abba..', '.abbbba.', 'abbbbbba', '.abbbba.', '..abba..', '...aa...'] },
  'outline-clean/fail/l-corner': { f: ['...aa...', '..aabba.', '.abbbba.', 'abbbbbba', '.abbbba.', '..abba..', '...aa...'] },
  'circle-clean/pass/d9': { f: disc(9) },
  'circle-clean/pass/d12': { f: disc(12) },
  'circle-clean/fail/bump': { f: disc(11).map((r, i) => (i === 0 ? r.slice(0, 1) + 'a' + r.slice(2) : r)) },
  'circle-clean/fail/square': { f: disc(12, 4) },
  'canvas-size/pass/8x8': { f: Array(8).fill('aaaaaaaa') },
  'canvas-size/fail/16x16-scaled': { f: Array(16).fill('aaaaaaaaaaaaaaaa') },
  'palette-subset/pass/ramp': { f: ['aabb', 'bbcc', 'cc..', '....'] },
  'palette-subset/fail/off-palette': { f: ['aabb', 'bbxx', 'cc..', '....'] },
  'palette-count/pass/three': { f: ['aabb', 'bbcc', 'cc..', '....'] },
  'palette-count/fail/four': { f: ['aabb', 'bbcc', 'ccxx', '....'] },
  'orphans/pass/clean': { f: ['aaaa', 'abba', 'abba', 'aaaa'] },
  'orphans/fail/two-orphans': { f: ['aaaa', 'aaca', 'aaaa', 'aaab'] },
  // dark to light: purple -> magenta -> orange -> yellow (hue turns one way); the fail ramp only changes brightness
  'hue-shift/pass/purple-to-yellow': { f: ['pqrs'] },
  'hue-shift/fail/brightness-only': { f: ['uvwk'] },
  'hue-shift/fail/zigzag': { f: ['prxs'] },
  'doubles/pass/ratio-2-1': { f: lineRows([2, 2, 2, 2, 2]) },
  'doubles/fail/l-corners': { f: ['a...', 'aa..', '.aa.', '..aa'] },
  'line-consistency/pass/ratio-2-1': { f: lineRows([2, 2, 2, 2, 2]) },
  'line-consistency/fail/uneven': { f: lineRows([2, 2, 2, 5, 2, 2]) },
  // quarter-circle-like arc: flat, then steeper (stretches 4,3,2,1,1,...) vs the same with a stray long stretch
  'curve-monotonic/pass/arc': { f: ['aaaa........', '....aaa.....', '.......aa...', '.........a..', '..........a.', '..........a.', '...........a'] },
  'curve-monotonic/fail/bumpy': { f: ['aaaa........', '....a.......', '.....aaa....', '........a...', '.........aa.', '...........a'] },
  'tile-seams/pass/checker': { f: ['abab', 'baba', 'abab', 'baba'] },
  'tile-seams/fail/edge-column': { f: ['aaac', 'aaac', 'aaac', 'aaac'] },
};
for (const [path, { f }] of Object.entries(fixtures)) {
  const [id, side, name] = path.split('/');
  const dir = `tests/fixtures/graders/${id}/${side}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${name}.png`, encodePng(draw(f!)));
}

// Rendered spheres on transparency (stage and cast shadow removed, like a learner's export).
const ramp = rampFromHex(['#2b0f1e', '#5a1a2e', '#8a2b3a', '#c9473f', '#f0874a', '#ffd98a']);
function sphere(dir: number, error?: ShadingError) {
  const { image, tones } = shade({ form: sphereForm(), ramp, dir, error });
  tones.forEach((t, i) => { if (t === 'stage' || t === 'cast') image.data[i * 4 + 3] = 0; });
  return image;
}
const spheres: Record<string, { width: number; height: number; data: Uint8ClampedArray }> = {
  'light-direction/pass/top-left': sphere(7),
  'light-direction/fail/bottom-right': sphere(3),
  'pillow/pass/lit-top-left': sphere(7),
  'pillow/fail/pillow': sphere(7, 'pillow'),
  'banding/pass/lit-top-left': sphere(7),
  'banding/fail/banded': sphere(7, 'banding'),
  'banding/fail/pillow': sphere(7, 'pillow'),
};
/** Two spheres side by side, lit from lamp directions `a` and `b`. */
function pair(a: number, b: number) {
  const l = sphere(a), r = sphere(b), w = l.width;
  const data = new Uint8ClampedArray(w * 2 * l.height * 4);
  for (let y = 0; y < l.height; y++) {
    data.set(l.data.subarray(y * w * 4, (y + 1) * w * 4), y * w * 8);
    data.set(r.data.subarray(y * w * 4, (y + 1) * w * 4), y * w * 8 + w * 4);
  }
  return { width: w * 2, height: l.height, data };
}
spheres['light-consistency/pass/same-lamp'] = pair(7, 7);
spheres['light-consistency/fail/mixed-lamps'] = pair(7, 3);
for (const [path, img] of Object.entries(spheres)) {
  const [id, side, name] = path.split('/');
  mkdirSync(`tests/fixtures/graders/${id}/${side}`, { recursive: true });
  writeFileSync(`tests/fixtures/graders/${id}/${side}/${name}.png`, encodePng(img));
}
