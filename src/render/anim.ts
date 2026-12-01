import type { Rng } from '../core/rng';
import { PixelBuffer } from './buffer';
import { hexToRgb } from './colour';

/**
 * Tiny animation renderer for the timing/spacing drills (module M14): a ball hopping across the canvas.
 * One hop = `n` frames from ground contact to ground contact. Height follows a parabola (even steps in time give
 * wide spacing at the bottom and tight spacing at the top: ease out and ease in). The ball squashes at contact.
 * `planHop` returns per-frame ball placement; `renderBallFrame` draws one frame (registered as `anim-ball`).
 */
export const ANIM_BALL = 'anim-ball';
export interface BallFrame { cx: number; cy: number; rx: number; ry: number }
export interface BallParams extends BallFrame { w: number; h: number; bg: string; fg: string; ground: string; groundY: number }

export interface Hop { w: number; h: number; groundY: number; frames: BallFrame[] }

/** `n` frames of one hop. `apex` = peak height in px above the ground contact; `d` = ball diameter. */
export function planHop(n: number, d: number, apex: number, w = 56): Hop {
  const h = Math.ceil(apex + d + 8);
  const groundY = h - 3; // first row of the ground
  const frames: BallFrame[] = [];
  const x0 = Math.ceil(d / 2) + 2, x1 = w - Math.ceil(d / 2) - 2;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const height = apex * 4 * t * (1 - t);
    const contact = i === 0 || i === n - 1;
    const rx = d / 2 + (contact ? 1.5 : 0), ry = d / 2 - (contact ? 1.5 : 0);
    frames.push({ cx: x0 + t * (x1 - x0), cy: groundY - ry - height, rx, ry });
  }
  return { w, h, groundY, frames };
}

/** Moves one interior frame off the arc, vertically by `delta` px (never below the ground). Returns the new hop. */
export function bumpFrame(hop: Hop, index: number, delta: number): Hop {
  const frames = hop.frames.map((f, i) => (i === index ? { ...f, cy: Math.min(hop.groundY - f.ry, f.cy + delta) } : f));
  return { ...hop, frames };
}

export function renderBallFrame(p: BallParams): PixelBuffer {
  const buf = new PixelBuffer(p.w, p.h);
  buf.fill(hexToRgb(p.bg));
  const ground = hexToRgb(p.ground), fg = hexToRgb(p.fg);
  for (let y = p.groundY; y < p.h; y++) for (let x = 0; x < p.w; x++) buf.set(x, y, ground);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const dx = (x + 0.5 - p.cx) / p.rx, dy = (y + 0.5 - p.cy) / p.ry;
    if (dx * dx + dy * dy <= 1) buf.set(x, y, fg);
  }
  return buf;
}

export const ballRef = (hop: Hop, f: BallFrame, bg: string, fg: string, ground: string) => ({
  renderer: ANIM_BALL,
  params: { w: hop.w, h: hop.h, groundY: hop.groundY, cx: round(f.cx), cy: round(f.cy), rx: f.rx, ry: f.ry, bg, fg, ground } satisfies BallParams,
});
const round = (n: number): number => Math.round(n * 100) / 100;

export function animColours(rng: Rng): { bg: string; fg: string; ground: string } {
  const hue = rng.int(0, 359);
  const hex = (h: number, s: number, v: number): string => {
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return '#' + [r, g, b].map((v2) => Math.round((v2 + m) * 255).toString(16).padStart(2, '0')).join('');
  };
  return { bg: hex(hue, 0.3, 0.25), fg: hex((hue + rng.int(60, 300)) % 360, 0.55, 0.95), ground: hex(hue, 0.25, 0.45) };
}

/** `anim-trail`: the positions of one object in every frame of a hop, drawn as 3x3 dots on one image (a spacing chart). */
export const ANIM_TRAIL = 'anim-trail';
export interface TrailParams { w: number; h: number; groundY: number; points: { x: number; y: number }[]; bg: string; fg: string; ground: string }
export function renderTrail(p: TrailParams): PixelBuffer {
  const buf = new PixelBuffer(p.w, p.h);
  buf.fill(hexToRgb(p.bg));
  const ground = hexToRgb(p.ground), fg = hexToRgb(p.fg);
  for (let y = p.groundY; y < p.h; y++) for (let x = 0; x < p.w; x++) buf.set(x, y, ground);
  for (const pt of p.points) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) buf.set(Math.round(pt.x) + dx, Math.round(pt.y) + dy, fg);
  return buf;
}
