import { PixelBuffer } from './buffer';
import type { RGB } from './colour';
import type { Ramp } from './ramp';

/**
 * Shading renderer: surface normals -> Lambert -> quantised bands.
 * Ported from reference/shading-quiz.html. Forms plug in as `FormFn`s (sphere here;
 * cube, cylinder, cone and torus follow in M1.3).
 *
 * Ramp roles (index 0 darkest): 0 outline, 1 core shadow, 2 reflected light / shadow,
 * 3 midtone, 4 light, 5 highlight.
 */

export const SIZE = 32;

/** The 8 lamp positions, as [x, y] on screen with y up (so "top" is [0, 1]). Index order is clockwise from top. */
export const LIGHT_DIRS: readonly (readonly [number, number])[] = [
  [0, 1], [0.7071, 0.7071], [1, 0], [0.7071, -0.7071],
  [0, -1], [-0.7071, -0.7071], [-1, 0], [-0.7071, 0.7071],
];
export const LIGHT_NAMES = [
  'top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left', 'top-left',
] as const;

/** Direction index of the mirror image (left-right flip) of a light. */
const rad = (deg: number): number => (deg * Math.PI) / 180;

export const mirrorDir = (d: number): number => (8 - d) % 8;

export type Vec3 = readonly [number, number, number];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** What a form reports for one pixel; null means the pixel is outside the form. */
export interface Surface {
  n: Vec3;            // unit normal, z towards the viewer
  curved?: boolean;   // curved surfaces get reflected light
  flat?: boolean;     // flat faces never reach the highlight band
  centre: readonly [number, number]; // used only by the pillow-shading error
  radius: number;
}
export type FormFn = (x: number, y: number) => Surface | null;

/** Floor position of a form's shadow (pixel row) used by the cast shadow. */
export interface FormSpec {
  surface: FormFn;
  shadowY: number;
}

export function sphereForm(): FormSpec {
  const cx = 16, cy = 14, r = 10.5;
  return {
    shadowY: 26,
    surface(x, y) {
      const nx = (x + 0.5 - cx) / r, ny = -(y + 0.5 - cy) / r, q = 1 - nx * nx - ny * ny;
      if (q < 0) return null;
      return { n: [nx, ny, Math.sqrt(q)], curved: true, centre: [cx, cy], radius: r };
    },
  };
}

/**
 * Deliberate mistakes for the spot-the-error drills.
 * - pillow: brightness from distance to the centre, ignoring the lamp
 * - castWrong: cast shadow on the lamp side (needs a lamp with dx != 0 and dy >= 0)
 * - mixed: a second, stray highlight from the mirrored lamp (needs dx != 0)
 * - banding: light-aware, but each ramp colour hugs the outline as an equal-width stripe
 * - reflectedTooBright: reflected light as bright as the lit side (curved forms only)
 * - noCoreShadow: the darkest shadow band is missing, the form never turns away
 */
export type ShadingError = 'pillow' | 'castWrong' | 'mixed' | 'banding' | 'reflectedTooBright' | 'noCoreShadow';

export interface ShadeOptions {
  form: FormSpec;
  ramp: Ramp;        // 6 colours
  dir: number;       // 0..7 index into LIGHT_DIRS
  /** Lamp direction in degrees clockwise from the top (0 = top, 90 = right). Overrides `dir`; lets drills use 16 positions or more. */
  angle?: number;
  /** Lamp height in degrees above the floor (default 37, the original fixed lamp). Higher = more overhead: lighter faces, shorter cast shadow. */
  elevation?: number;
  error?: ShadingError;
  stage?: RGB;
  shadow?: RGB;
}

export const DEFAULT_STAGE: RGB = [0x46, 0x3a, 0x5c];
export const DEFAULT_SHADOW: RGB = [0x2a, 0x21, 0x3a];

/** Lambert value d (-1..1) -> ramp index. Flat faces are capped below the highlight. */
export function bandOf(d: number, flat = false): number {
  const b = d > 0.9 ? 5 : d > 0.7 ? 4 : d > 0.25 ? 3 : d > -0.1 ? 2 : 1;
  return flat ? Math.min(b, 4) : b;
}

/** Lambert value below which curved surfaces get reflected light. -0.45 (the prototype's value) is almost never reached by a non-outline pixel at 32 px. */
const REFLECT_D = -0.3;

/** What a pixel of a shaded image is, for click-the-tone drills. */
export type Tone = 'outline' | 'highlight' | 'light' | 'halftone' | 'core' | 'reflected' | 'cast' | 'stage';
const BAND_TONE: Tone[] = ['outline', 'core', 'halftone', 'light', 'light', 'highlight']; // by ramp index; 3 and 4 both read as "light"

export interface ShadedResult {
  image: PixelBuffer;
  /** Row-major, SIZE*SIZE. */
  tones: Tone[];
}

export function renderShaded(opts: ShadeOptions): PixelBuffer {
  return shade(opts).image;
}

/** Same render, plus a per-pixel tone label (the renderer knows which rule produced each pixel). */
export function shade(opts: ShadeOptions): ShadedResult {
  if (opts.ramp.length < 6) throw new Error('shading needs a 6-colour ramp');
  const { form, ramp, error } = opts;
  const [dx, dy] = opts.angle === undefined ? LIGHT_DIRS[opts.dir]! : [Math.sin(rad(opts.angle)), Math.cos(rad(opts.angle))] as const;
  // Default lamp: horizontal part 0.8, vertical 0.6 (about 37 degrees up). Only an explicit elevation changes that.
  const [kh, kv] = opts.elevation === undefined ? [0.8, 0.6] : [Math.cos(rad(opts.elevation)), Math.sin(rad(opts.elevation))];
  const light = norm([dx * kh, dy * kh, kv]);
  const mixedLight = norm([-dx * kh, dy * kh, kv]); // wrong-side lamp for the 'mixed' error
  // A higher lamp throws a shorter shadow (length ~ 1/tan(elevation)); 1 at the default lamp.
  const reach = opts.elevation === undefined ? 1 : Math.min(1.8, Math.max(0.25, (kh / kv) / (0.8 / 0.6)));
  const out = new PixelBuffer(SIZE, SIZE);
  const tones: Tone[] = new Array<Tone>(SIZE * SIZE).fill('stage');

  // Stage and cast shadow. Light from below casts no floor shadow worth drawing.
  const flip = error === 'castWrong' ? -1 : 1;
  const scx = 16 - (dy >= 0 ? dx * 5 * flip * reach : 0);
  const srx = dy >= 0 ? 9 + Math.abs(dx) * 3 * reach : 7;
  const sry = dy >= 0 ? 2.6 : 1.6;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const inShadow = ((x + 0.5 - scx) / srx) ** 2 + ((y + 0.5 - form.shadowY) / sry) ** 2 <= 1;
      out.set(x, y, inShadow ? (opts.shadow ?? DEFAULT_SHADOW) : (opts.stage ?? DEFAULT_STAGE));
      if (inShadow) tones[y * SIZE + x] = 'cast';
    }
  }

  const surf: (Surface | null)[] = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) surf[y * SIZE + x] = form.surface(x, y);
  const at = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < SIZE && y < SIZE && surf[y * SIZE + x] != null;

  // Distance (in steps, 4-neighbour) from each form pixel to the outside; the outline ring is 0.
  const edge = new Array<number>(SIZE * SIZE).fill(-1);
  const queue: number[] = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    if (surf[y * SIZE + x] && (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1))) {
      edge[y * SIZE + x] = 0; queue.push(y * SIZE + x);
    }
  }
  for (let qi = 0; qi < queue.length; qi++) {
    const i = queue[qi]!, x = i % SIZE, y = Math.floor(i / SIZE);
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
      if (at(nx, ny) && edge[ny * SIZE + nx] === -1) { edge[ny * SIZE + nx] = edge[i]! + 1; queue.push(ny * SIZE + nx); }
    }
  }

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const s = surf[y * SIZE + x];
      if (!s) continue;
      // Outline: any form pixel touching the outside (4-neighbours) becomes ramp[0].
      if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) { out.set(x, y, ramp[0]!); tones[y * SIZE + x] = 'outline'; continue; }
      let b: number;
      let reflected = false;
      if (error === 'pillow') {
        // Brightness from distance to the centre, ignoring the light entirely.
        const dist = Math.hypot(x + 0.5 - s.centre[0], y + 0.5 - s.centre[1]) / s.radius;
        b = bandOf(0.98 - 1.45 * dist);
      } else {
        const d = dot(s.n, light);
        b = bandOf(d, s.flat);
        if (s.curved && d < REFLECT_D) { b = error === 'reflectedTooBright' ? 4 : 2; reflected = true; } // reflected light on the shadow side
        if (error === 'noCoreShadow') b = Math.max(b, 2);
        if (error === 'banding') b = Math.min(b, 1 + edge[y * SIZE + x]! ); // stripes parallel to the outline
        if (error === 'mixed' && dot(s.n, mixedLight) > 0.86) b = 5; // stray highlight
      }
      out.set(x, y, ramp[b]!);
      tones[y * SIZE + x] = reflected && error !== 'reflectedTooBright' ? 'reflected' : BAND_TONE[b]!;
    }
  }
  return { image: out, tones };
}
