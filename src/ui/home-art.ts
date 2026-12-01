import { renderPayload, type LightDirectionPayload } from '../generators/light-direction';
import { PixelBuffer, drawToCanvas } from '../render/buffer';
import { hexToRgb, hsvToRgb, rgbToHex, type RGB } from '../render/colour';
import { buildRamp } from '../render/ramp';
import type { FormId } from '../render/forms';

/**
 * Pixel art for the Home page, all drawn in code (no image files): a wordmark, a row of shaded forms from the course's
 * own renderer, and small 16x16 icons for the three ways to use the app and for every module.
 */

// --- hero: three lit forms from the course's own renderer (3 tones each), on a transparent background
const HERO: { form: FormId; hue: number; shift: number }[] = [
  { form: 'cube', hue: 215, shift: -12 }, { form: 'sphere', hue: 10, shift: 14 }, { form: 'cone', hue: 245, shift: -12 },
];
const STAGE: RGB = [1, 2, 3], SHADOW: RGB = [4, 5, 6]; // marker colours, turned transparent / soft below

/** The forms in one row, drawn at integer `scale` straight onto the page (no background box). */
export function heroForms(scale: number): HTMLCanvasElement {
  const parts = HERO.map(({ form, hue, shift }) => {
    // Three tones only: dark, mid, light. The renderer wants 6 ramp slots (outline, core, shadow, mid, light, highlight):
    // outline and both shadow slots share the dark tone, the two light slots share the light tone.
    const base = hsvToRgb([hue, 0.5, 0.86]);
    const [dark, mid, light] = buildRamp({ base, steps: 3, hueShift: shift, valueRange: [0.5, 0.98] }).map((c) => rgbToHex(c)) as [string, string, string];
    const ramp = [dark, dark, dark, mid, light, light];
    const p: LightDirectionPayload = { form, ramp, stage: rgbToHex(STAGE), shadow: rgbToHex(SHADOW), dir: 7, mirrored: false, directions: 8 };
    return renderPayload(p);
  });
  const w = parts.reduce((n, b) => n + b.width, 0), h = Math.max(...parts.map((b) => b.height));
  const row = new PixelBuffer(w, h);
  let x0 = 0;
  for (const b of parts) {
    for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) {
      const { rgb, a } = b.get(x, y);
      const isStage = rgb[0] === STAGE[0] && rgb[1] === STAGE[1] && rgb[2] === STAGE[2];
      const isShadow = rgb[0] === SHADOW[0] && rgb[1] === SHADOW[1] && rgb[2] === SHADOW[2];
      if (isStage) continue;
      if (isShadow) row.set(x0 + x, y, [0, 0, 0], 38); else row.set(x0 + x, y, rgb, a);
    }
    x0 += b.width;
  }
  const canvas = document.createElement('canvas');
  drawToCanvas(canvas, row, scale);
  canvas.className = 'hero-forms';
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}

// --- 16x16 icons from tiny painting helpers
type Pal = [outline: RGB, mid: RGB, light: RGB, accent: RGB];
class Canvas16 {
  readonly buf = new PixelBuffer(16, 16);
  constructor(private pal: Pal) {}
  px(x: number, y: number, c: 0 | 1 | 2 | 3): void { this.buf.set(x, y, this.pal[c]); }
  rect(x: number, y: number, w: number, h: number, c: 0 | 1 | 2 | 3): void { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  disc(cx: number, cy: number, r: number, c: 0 | 1 | 2 | 3): void { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) this.px(cx + x, cy + y, c); }
  line(x0: number, y0: number, x1: number, y1: number, c: 0 | 1 | 2 | 3): void {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (;;) { this.px(x, y, c); if (x === x1 && y === y1) return; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } }
  }
  /** A lit sphere: outline, mid body, light crescent top-left, highlight. */
  sphere(cx: number, cy: number, r: number): void { this.disc(cx, cy, r, 0); this.disc(cx, cy, r - 1, 1); this.disc(cx - 1, cy - 1, Math.max(1, r - 3), 2); this.px(cx - 2, cy - 2, 3); }
}

const ICONS: Record<string, (c: Canvas16) => void> = {
  // the three ways to use the app
  learn: (c) => { c.rect(2, 3, 12, 10, 0); c.rect(3, 4, 5, 8, 2); c.rect(8, 4, 5, 8, 1); c.rect(7, 3, 2, 10, 0); for (const y of [5, 7, 9]) { c.rect(4, y, 3, 1, 1); c.rect(9, y, 3, 1, 2); } },
  practise: (c) => { c.disc(8, 8, 6, 0); c.disc(8, 8, 5, 2); c.disc(8, 8, 3, 1); c.disc(8, 8, 1, 3); },
  draw: (c) => { c.line(3, 13, 12, 4, 0); c.line(4, 13, 13, 4, 1); c.line(2, 13, 11, 4, 1); c.rect(2, 12, 2, 2, 3); c.rect(12, 3, 2, 2, 2); },
  session: (c) => { c.rect(2, 4, 10, 9, 0); c.rect(3, 5, 8, 7, 2); c.rect(5, 2, 9, 9, 0); c.rect(6, 3, 7, 7, 1); c.disc(9, 7, 2, 0); c.px(9, 6, 3); c.rect(9, 7, 2, 1, 3); },
  // modules m00..m17
  m00: (c) => { c.rect(1, 2, 14, 10, 0); c.rect(2, 3, 12, 8, 1); for (let x = 3; x < 13; x += 3) for (let y = 4; y < 10; y += 3) c.px(x, y, 2); c.rect(6, 12, 4, 2, 0); c.rect(4, 14, 8, 1, 0); },
  m01: (c) => { for (let k = 0; k < 6; k++) { c.rect(1 + k * 2, 12 - k * 2, 2, 1, 2); c.rect(1 + k * 2, 13 - k * 2, 2, 1, 0); } c.px(14, 2, 3); },
  m02: (c) => { c.disc(6, 7, 5, 0); c.disc(6, 7, 4, 1); c.rect(9, 9, 6, 6, 0); c.rect(10, 10, 4, 4, 3); },
  m03: (c) => { c.disc(8, 8, 7, 0); c.disc(8, 8, 5, 2); c.disc(8, 8, 3, 1); c.px(6, 5, 3); },
  m04: (c) => { [3, 2, 1, 0].forEach((tone, i) => { c.rect(2 + i * 3, 3 + i, 3, 10 - i, tone === 0 ? 0 : (tone as 1 | 2 | 3)); }); c.rect(2, 13, 12, 1, 0); },
  m05: (c) => { c.sphere(8, 7, 6); c.rect(3, 14, 10, 1, 0); },
  m06: (c) => { c.rect(1, 9, 3, 5, 0); c.rect(5, 6, 3, 8, 1); c.rect(9, 3, 3, 11, 2); c.rect(13, 1, 2, 13, 3); c.rect(1, 14, 14, 1, 0); },
  m07: (c) => { for (let y = 3; y < 13; y++) { const x = 3 + Math.floor((y - 3) * 0.8); c.rect(2, y, x - 2, 1, 1); c.px(x, y, 2); c.px(x + 1, y, 0); } c.rect(11, 3, 3, 10, 2); },
  m08: (c) => { c.rect(1, 2, 14, 12, 0); for (let y = 0; y < 10; y++) for (let x = 0; x < 12; x++) { const t = x / 11; const on = t < 0.34 ? false : t > 0.66 ? true : (x + y) % 2 === 0; c.px(2 + x, 3 + y, on ? 2 : 1); } },
  m09: (c) => { c.rect(2, 3, 4, 3, 1); c.rect(3, 6, 2, 1, 1); c.rect(9, 2, 5, 4, 2); c.rect(10, 6, 3, 1, 2); c.rect(3, 10, 5, 4, 3); c.rect(10, 10, 4, 3, 1); c.px(1, 8, 0); },
  m10: (c) => { c.rect(6, 2, 4, 3, 0); c.rect(7, 2, 2, 2, 3); c.disc(8, 10, 5, 0); c.disc(8, 10, 4, 1); c.rect(5, 10, 6, 3, 3); c.px(6, 8, 2); },
  m11: (c) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { c.rect(1 + i * 7, 1 + j * 7, 7, 7, 0); c.rect(2 + i * 7, 2 + j * 7, 5, 5, (i + j) % 2 ? 1 : 2); c.px(3 + i * 7, 3 + j * 7, 3); } },
  m12: (c) => { c.disc(11, 4, 2, 3); c.rect(0, 12, 16, 3, 0); for (let x = 0; x < 16; x++) c.rect(x, 7 + Math.round(Math.sin(x / 2.2) * 1.5), 1, 5, 2); for (let x = 0; x < 16; x++) c.rect(x, 10 + Math.round(Math.cos(x / 1.8) * 1.4), 1, 4, 1); },
  m13: (c) => { c.rect(5, 1, 6, 5, 0); c.rect(6, 2, 4, 3, 3); c.px(7, 3, 0); c.px(9, 3, 0); c.rect(4, 6, 8, 5, 0); c.rect(5, 7, 6, 3, 1); c.rect(5, 11, 2, 4, 0); c.rect(9, 11, 2, 4, 0); c.rect(5, 11, 2, 3, 2); c.rect(9, 11, 2, 3, 2); },
  m14: (c) => { for (let i = 0; i < 5; i++) { const x = 1 + i * 3, y = 12 - Math.round(Math.sin((i / 4) * Math.PI) * 8); c.px(x, y + 1, 2); if (i === 3) c.disc(x + 1, y + 1, 2, 3); } c.rect(0, 14, 16, 1, 0); },
  m15: (c) => { c.rect(7, 1, 2, 1, 0); for (let k = 0; k < 6; k++) { c.rect(7 - k, 2 + k, 2 + k * 2, 1, 3); } for (let k = 0; k < 6; k++) { c.rect(2, 8 + k, 6, 1, 1); c.rect(8, 8 + k, 6, 1, 2); } c.rect(2, 7, 1, 7, 0); c.rect(13, 7, 1, 7, 0); c.rect(8, 8, 1, 6, 0); c.rect(2, 14, 12, 1, 0); },
  m16: (c) => { c.rect(1, 3, 14, 10, 0); c.rect(2, 4, 12, 8, 1); c.rect(2, 4, 12, 1, 2); c.rect(4, 7, 8, 2, 0); c.rect(5, 7, 5, 2, 3); },
  m17: (c) => { c.rect(4, 2, 8, 6, 0); c.rect(5, 2, 6, 5, 3); c.rect(2, 3, 2, 3, 0); c.rect(12, 3, 2, 3, 0); c.rect(7, 8, 2, 3, 0); c.rect(5, 11, 6, 2, 0); c.rect(6, 11, 4, 1, 2); c.px(6, 3, 2); },
};

const TILE_HUES = [215, 8, 150, 38, 280, 190, 330, 100, 20, 250, 170, 60, 200, 340, 120, 230, 300, 45];
/** Icon for a module id like `m05-shading` (falls back to a plain sphere), on a transparent 16x16 canvas scaled by `scale`. */
export function icon(kind: string, scale: number, hue = 215): HTMLCanvasElement {
  const key = /^m\d\d/.test(kind) ? kind.slice(0, 3) : kind;
  const pal: Pal = [hsvToRgb([hue, 0.6, 0.22]), hsvToRgb([hue, 0.55, 0.62]), hsvToRgb([hue + 6, 0.35, 0.92]), hsvToRgb([hue + 40, 0.5, 1])];
  const cv = new Canvas16(pal);
  (ICONS[key] ?? ((c: Canvas16) => c.sphere(8, 8, 6)))(cv);
  const canvas = document.createElement('canvas');
  drawToCanvas(canvas, cv.buf, scale);
  canvas.className = 'pixel-icon';
  canvas.setAttribute('aria-hidden', 'true');
  return canvas;
}
/** Hue for a module by its order (m00 -> first), so neighbours differ. */
export const moduleHue = (id: string): number => TILE_HUES[Number(/^m(\d\d)/.exec(id)?.[1] ?? 0) % TILE_HUES.length]!;
