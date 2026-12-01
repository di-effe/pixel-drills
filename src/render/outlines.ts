import type { Rng } from '../core/rng';
import { findDoubles, type Pixel } from '../graders/analysis/lines';
import { PixelBuffer } from './buffer';
import type { RGB } from './colour';
import { hexToRgb } from './colour';
import { FORMS, type FormId } from './forms';
import { rampFromHex } from './ramp';
import { LIGHT_DIRS, shade } from './shading';

/**
 * Outline styles for the M03 drills. The shaded form from `shade()` comes with a one-pixel ring (tone `outline`);
 * `renderOutlined` recolours that ring:
 * - `none`    the ring takes the colour of the pixels just inside it, so the form has no separate outline
 * - `black`   one near-black colour everywhere
 * - `coloured` the darkest colour of the form's own ramp everywhere (a dark, tinted outline)
 * - `selout`  selective outline: the ring is darkest on the shadow side and steps up toward the midtone on the lit side
 * `outlineDir` lets a drill light the outline from a different lamp than the shading (the "wrong sel-out" option).
 */
export type OutlineStyle = 'none' | 'black' | 'coloured' | 'selout';
export const OUTLINE_STYLES: OutlineStyle[] = ['none', 'black', 'coloured', 'selout'];
export const OUTLINE_BLACK: RGB = [12, 10, 14];

export interface OutlinedPayload {
  form: FormId;
  ramp: string[];   // 6 hex colours, darkest first
  stage: string;
  shadow: string;
  dir: number;      // lamp index for the shading
  style: OutlineStyle;
  /** Lamp index that lights the sel-out ring; defaults to `dir`. */
  outlineDir?: number;
}

export const OUTLINE_STYLED = 'outline-styled';

export function renderOutlined(p: OutlinedPayload): PixelBuffer {
  const form = FORMS[p.form]();
  const ramp = rampFromHex(p.ramp);
  const { image, tones } = shade({ form, ramp, dir: p.dir, stage: hexToRgb(p.stage), shadow: hexToRgb(p.shadow) });
  const [lx, ly] = LIGHT_DIRS[p.outlineDir ?? p.dir]!;
  const N = image.width;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && !['outline', 'stage', 'cast'].includes(tones[y * N + x]!);
  const before = image.scaled(1); // read neighbours from the untouched render
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (tones[y * N + x] !== 'outline') continue;
    if (p.style === 'black') image.set(x, y, OUTLINE_BLACK);
    else if (p.style === 'coloured') image.set(x, y, ramp[0]!);
    else if (p.style === 'selout') {
      const c = form.surface(x, y)!.centre;
      const vx = x + 0.5 - c[0], vy = -(y + 0.5 - c[1]), len = Math.hypot(vx, vy) || 1;
      const dot = (vx * lx + vy * ly) / len;
      image.set(x, y, ramp[Math.min(3, Math.max(0, Math.round(1.2 + 2.2 * dot)))]!);
    } else {
      const nb = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].find(([dx, dy]) => inside(x + dx!, y + dy!));
      if (nb) image.set(x, y, before.get(x + nb[0]!, y + nb[1]!).rgb);
    }
  }
  return image;
}

/* ---------- outline doubles ---------- */

export const OUTLINE_SIZE = 32;

/** Inner boundary of a pixel set: members with an empty 4-neighbour. */
const boundary = (set: Set<string>): Pixel[] =>
  [...set].map((k) => { const [x, y] = k.split(',').map(Number); return { x: x!, y: y! }; })
    .filter(({ x, y }) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !set.has(`${x + dx!},${y + dy!}`)));

const ringImage = (ring: Pixel[], size = OUTLINE_SIZE): PixelBuffer => {
  const b = new PixelBuffer(size, size);
  for (const p of ring) b.set(p.x, p.y, [255, 255, 255]);
  return b;
};

export interface OutlinedShape {
  /** Interior fill pixels (everything inside the shape that is not outline). */
  fill: Pixel[];
  /** The 1-px outline, doubles removed (clean) or with one planted double. */
  ring: Pixel[];
  /** The planted extra pixel; empty for a clean outline. */
  doubles: Pixel[];
}

/**
 * Take a filled shape, draw its 1-px outline and remove every double (L-corner) so the outline is pixel-perfect.
 * With `plant`, add one extra pixel next to the ring that makes exactly one new double; verified with `findDoubles`,
 * the same analysis the `doubles` grader uses. Undefined when the shape cannot give a clean ring / a plantable spot.
 */
export function buildOutlinedShape(rng: Rng, shape: Pixel[], plant: boolean): OutlinedShape | undefined {
  const set = new Set(shape.map((p) => `${p.x},${p.y}`));
  let ring = boundary(set);
  const removed = new Set<string>(); // doubles taken out of the outline become background, not fill, so the edge stays one pixel thick
  // Remove doubles one at a time (the corner pixel of an L), keeping the ring 8-connected.
  for (let guard = 0; guard < 200; guard++) {
    const found = findDoubles(ringImage(ring));
    if (!found.length) break;
    const d = found[0]!;
    ring = ring.filter((p) => !(p.x === d.x && p.y === d.y));
    removed.add(`${d.x},${d.y}`);
  }
  if (findDoubles(ringImage(ring)).length) return undefined;
  const inRing = new Set(ring.map((p) => `${p.x},${p.y}`));
  let doubles: Pixel[] = [];
  if (plant) {
    const cands: Pixel[] = [];
    for (const p of ring) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = { x: p.x + dx!, y: p.y + dy! };
      if (c.x >= 0 && c.y >= 0 && c.x < OUTLINE_SIZE && c.y < OUTLINE_SIZE && !inRing.has(`${c.x},${c.y}`)) cands.push(c);
    }
    for (const c of rng.shuffle(cands)) {
      const found = findDoubles(ringImage([...ring, c]));
      if (found.length === 1 && found[0]!.x === c.x && found[0]!.y === c.y) { doubles = [c]; ring = [...ring, c]; break; }
    }
    if (!doubles.length) return undefined;
  }
  const ringKeys = new Set(ring.map((p) => `${p.x},${p.y}`));
  const fill = shape.filter((p) => !ringKeys.has(`${p.x},${p.y}`) && !removed.has(`${p.x},${p.y}`));
  return { fill, ring, doubles };
}
