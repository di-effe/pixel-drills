import { renderers } from '../core/registry';
import { createRng } from '../core/rng';
import { discMask, maskPixels } from '../graders/analysis/circles';
import { renderPayload, type LightDirectionPayload } from '../generators/light-direction';
import { discCells, aaColours, renderAa, withAa, withBlur } from './aa';
import { crate, type View } from './boxes';
import { PixelBuffer } from './buffer';
import { blank, clusterPatch, materialPatch, scatterPatch, speckle, type Grid, type MaterialId } from './clusters';
import { figure } from './characters';
import { hexToRgb, hsvToRgb, rgbToHex, type RGB } from './colour';
import { gradientCells, patternCells, renderDither, cellsString, type PatternId } from './dither';
import type { FormId } from './forms';
import { buildRamp } from './ramp';
import { renderOutlined, type OutlineStyle } from './outlines';
import { LIGHT_DIRS, type ShadingError } from './shading';
import { repeatGrid, withSeam, wrappedTile } from './tiles';
import { mixHex, renderScene, type HillLayer } from './scene';
import { planHop } from './anim';
import { greyHex } from './value';
import { frameSource, nineSlice, outlineText, stretchFrame, textGrid, tileFrame } from './ui';

/**
 * Friendly picture renderers for lesson `figure` blocks (CLAUDE.md 7.4). Each takes a few readable params, wraps the course's own
 * drawing code, and returns a PixelBuffer on the same dark stage as `lines-figure`. They also work as quiz figures.
 */
export const STAGE = '#2a2f45';
const SHADOW = '#1c2030';

const hex = (h: number, s: number, v: number): string => rgbToHex(hsvToRgb([h, s, v]));
/** Draws a grid of palette indexes (0 = stage) onto a buffer with `pad` px of margin. */
function fromGrid(g: Grid, colours: string[], pad = 1, bg = STAGE): PixelBuffer {
  const h = g.length, w = g[0]!.length, buf = new PixelBuffer(w + 2 * pad, h + 2 * pad);
  buf.fill(hexToRgb(bg));
  const cols = colours.map((c): RGB => (c ? hexToRgb(c) : [0, 0, 0]));
  g.forEach((row, y) => row.forEach((v, x) => { if (v > 0 && cols[v]) buf.set(x + pad, y + pad, cols[v]!); }));
  return buf;
}
/** Paints every non-stage pixel one colour: the silhouette view (`silhouette: true` or a hex colour). */
function flatten(buf: PixelBuffer, v: unknown, bg = STAGE): PixelBuffer {
  if (!v) return buf;
  const ink = hexToRgb(typeof v === 'string' ? v : '#e8e8f0'), back = hexToRgb(bg);
  for (let y = 0; y < buf.height; y++) for (let x = 0; x < buf.width; x++) {
    const px = buf.get(x, y);
    if (px.rgb.some((c, i) => c !== back[i])) buf.set(x, y, ink);
  }
  return buf;
}
const num = (v: unknown, d: number): number => (typeof v === 'number' ? v : d);
const str = (v: unknown, d: string): string => (typeof v === 'string' ? v : d);

// --- pixel-art: hand-drawn art with a palette, optionally repeated as tiles
/**
 * { art: ["..aab", …], palette: { a: "#hex", b: "#hex" }, bg?, pad?, repeat?: [nx, ny] }
 * Characters not in `palette` (including '.' and ' ') are the background. `repeat` tiles the art nx by ny times.
 */
export function renderPixelArt(p: Record<string, unknown>): PixelBuffer {
  const art = (p.art as string[] | undefined) ?? [];
  if (!art.length) throw new Error('pixel-art: needs art');
  const palette = (p.palette as Record<string, string> | undefined) ?? {};
  const [nx, ny] = (p.repeat as [number, number] | undefined) ?? [1, 1];
  const w = Math.max(...art.map((r) => r.length)), h = art.length;
  const pad = num(p.pad, 1), bg = str(p.bg, STAGE);
  const buf = new PixelBuffer(w * nx + 2 * pad, h * ny + 2 * pad);
  buf.fill(hexToRgb(bg));
  for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) art.forEach((row, y) => [...row].forEach((ch, x) => {
    const c = palette[ch];
    if (c) buf.set(pad + tx * w + x, pad + ty * h + y, hexToRgb(c));
  }));
  return flatten(buf, p.silhouette, bg);
}

// --- lit forms
const LAMPS: Record<string, number> = { 'top': 0, 'top-right': 1, 'right': 2, 'bottom-right': 3, 'bottom': 4, 'bottom-left': 5, 'left': 6, 'top-left': 7 };
const lamp = (v: unknown, d = 7): number => (typeof v === 'string' ? LAMPS[v] ?? d : num(v, d));
/** Six ramp colours (outline, core, shadow, mid, light, highlight) from a hue; `tones: 3` collapses them to dark, mid, light. */
export function formRamp(h: number, tones = 6, sat = 0.5, shift?: number): string[] {
  const warm = h < 100 || h > 250;
  const r = buildRamp({ base: hsvToRgb([h, sat, 0.86]), satRange: sat === 0 ? [0, 0] : undefined, steps: tones === 3 ? 3 : 6, hueShift: shift ?? (warm ? 14 : -12), valueRange: tones === 3 ? [0.5, 0.98] : undefined }).map((c) => rgbToHex(c));
  return tones === 3 ? [r[0]!, r[0]!, r[0]!, r[1]!, r[2]!, r[2]!] : r;
}
/** { form: sphere|cube|cylinder|cone|torus, lamp: top-left|… or 0..7, hue?, grey?: true, shift?: degrees (0 = a flat one-hue ramp), tones?: 3|6, error?: pillow|banding|…, elevation? } */
export function renderLitForm(p: Record<string, unknown>): PixelBuffer {
  const payload: LightDirectionPayload = {
    form: str(p.form, 'sphere') as FormId, ramp: formRamp(num(p.hue, 215), num(p.tones, 6), p.grey ? 0 : 0.5, p.shift as number | undefined), stage: STAGE, shadow: SHADOW,
    dir: lamp(p.lamp ?? p.dir), mirrored: false, directions: 8,
    ...(p.error ? { error: p.error as ShadingError } : {}), ...(p.elevation !== undefined ? { elevation: num(p.elevation, 37) } : {}),
  };
  let buf = renderPayload(payload);
  if (p.mark === 'terminator' && payload.form === 'sphere') markTerminator(buf, payload.dir, payload.elevation);
  const crop = p.crop as [number, number, number, number] | undefined; // [x, y, w, h]: zoom in on a part (the caller picks a larger scale)
  if (crop) {
    const out = new PixelBuffer(crop[2], crop[3]);
    for (let y = 0; y < crop[3]; y++) for (let x = 0; x < crop[2]; x++) { const q = buf.get(crop[0] + x, crop[1] + y); out.set(x, y, q.rgb, q.a); }
    buf = out;
  }
  return buf;
}
/** Dots along the terminator of the sphere (centre 16,14, radius 10.5): the points where the surface turns edge-on to the lamp. Maths: n.L = 0 on the unit sphere. */
function markTerminator(buf: PixelBuffer, dir: number, elevation?: number): void {
  const [lx, ly] = LIGHT_DIRS[dir]!;
  const kv = elevation === undefined ? 0.6 : Math.sin((elevation * Math.PI) / 180);
  const sx = lx, sy = -ly, px = sy, py = -sx; // lamp direction and its perpendicular, in screen axes (y down)
  let i = 0;
  for (let u = -1; u <= 1.0001; u += 0.04) {
    const w = Math.sqrt(Math.max(0, 1 - u * u)), v = -kv * w; // along the lamp direction: nz = kh*w, and n.L = 0 gives v*kh + nz*kv = 0 ... v = -kv*w
    if (i++ % 2) continue;
    const X = u * px + v * sx, Y = u * py + v * sy;
    buf.set(Math.floor(16 + 10.5 * X), Math.floor(14 + 10.5 * Y), [255, 48, 48]);
  }
}
/** { form, lamp, style: none|black|coloured|selout, hue?, outlineLamp? } a form drawn with one of the outline styles. */
export function renderOutlineForm(p: Record<string, unknown>): PixelBuffer {
  return renderOutlined({
    form: str(p.form, 'sphere') as FormId, ramp: formRamp(num(p.hue, 215)), stage: STAGE, shadow: SHADOW, dir: lamp(p.lamp ?? p.dir),
    style: str(p.style, 'black') as OutlineStyle, ...(p.outlineLamp !== undefined ? { outlineDir: lamp(p.outlineLamp) } : {}),
  });
}

// --- views and characters
/** { view: side|top-down|three-quarter|isometric, size?: 20 } a crate: 1 top, 2 front/left, 3 right, 4 ground. */
export function renderCrate(p: Record<string, unknown>): PixelBuffer {
  const h = num(p.hue, 30);
  return flatten(fromGrid(crate(str(p.view, 'three-quarter') as View, num(p.size, 24), num(p.edge, 16)), ['', hex(h, 0.4, 0.95), hex(h, 0.55, 0.7), hex(h, 0.6, 0.45), hex(h, 0.3, 0.3)], 1), p.silhouette);
}
/** { heads: 4, view: front|side, spread?, legGap?, h?: 32, silhouette? } a plain figure: shirt, skin, trousers, eye. */
export function renderCharacter(p: Record<string, unknown>): PixelBuffer {
  const h = num(p.h, 32);
  return flatten(fromGrid(figure({ w: num(p.w, h), h, heads: num(p.heads, 4), view: str(p.view, 'front') as 'front' | 'side', spread: p.spread as number | undefined, legGap: p.legGap as number | undefined }),
    ['', '#5b7fd1', '#f0c8a0', '#6a5a8a', '#1b1b24'], 1), p.silhouette);
}

// --- dithering, anti-aliasing, clusters, materials, tiles
/** { pattern: checker|bayer2|bayer4|lines|noise, coverage: 0..1, w?, h?, a?, b?, seed? } or { gradient: bayer4|noise|split|mixed, w, h }. */
export function renderDitherFigure(p: Record<string, unknown>): PixelBuffer {
  const w = num(p.w, 16), h = num(p.h, 16), a = str(p.a, '#1f3a5f'), b = str(p.b, '#9fd0ff'), rng = createRng(num(p.seed, 5));
  const cells = p.gradient ? gradientCells(p.gradient as 'bayer4', w, h, rng) : patternCells(str(p.pattern, 'checker') as PatternId, w, h, num(p.coverage, 0.5), rng);
  return renderDither({ w, h, cells: cellsString(cells), a, b });
}
/** { d: 10, mode: none|aa|blur|wrong, fg?, bg? } a disc with no AA, clean one-colour AA, a blur filter, or AA in a wrong colour. */
export function renderAaDisc(p: Record<string, unknown>): PixelBuffer {
  const d = num(p.d, 10), mode = str(p.mode, 'none'), bg = str(p.bg, '#2a2f45'), fg = str(p.fg, '#f2d16b');
  const base = discCells(d, 2);
  const cells = mode === 'aa' ? withAa(base, 2) : mode === 'wrong' ? withAa(base, 4) : mode === 'blur' ? withBlur(base) : base;
  return renderAa({ w: cells[0]!.length, h: cells.length, cells: cells.map((r) => r.join('')).join(''), ...aaColours(bg, fg), wrong: '#ff4fd8' });
}
const GREENS = ['', '#3a4f6e', '#f2d16b', '#5a3f6e'];
/** { kind: clean|noise|speckle, w?, h?, count?, seed? } accent pixels as clean clusters, scattered noise, or clean clusters plus strays. */
export function renderClusterFigure(p: Record<string, unknown>): PixelBuffer {
  const w = num(p.w, 16), h = num(p.h, 16), rng = createRng(num(p.seed, 3)), kind = str(p.kind, 'clean');
  let g: Grid = clusterPatch(rng, w, h, num(p.count, 5), 6);
  if (kind === 'noise') g = scatterPatch(rng, g);
  if (kind === 'speckle') speckle(rng, g, num(p.strays, 4));
  return fromGrid(g.map((r) => r.map((v) => (v === 1 ? 2 : 1))), GREENS, 1);
}
/** { id: wood|brick|grass|water, seed?, colours?: [base, light, dark] } a 16x16 material swatch in three tones. */
const MAT: Record<string, string[]> = {
  wood: ['#8a5a36', '#b98a58', '#5a3a22'], brick: ['#a34a3a', '#c9715a', '#4a3a3a'], grass: ['#3f7a3f', '#8fd05a', '#265a32'], water: ['#2f5f9f', '#9fd0ff', '#1d3f78'],
};
export function renderMaterial(p: Record<string, unknown>): PixelBuffer {
  const id = str(p.id, 'wood') as MaterialId;
  const g = materialPatch(createRng(num(p.seed, 2)), id, num(p.n, 16));
  return fromGrid(g.map((r) => r.map((v) => v + 1)), ['', ...((p.colours as string[] | undefined) ?? MAT[id]!)], 0, '#000000');
}
/** { seed?, n?: 12, seam?: true, repeat?: [3, 3] } a seamless tile (or one with a visible seam) repeated. */
export function renderTileRepeat(p: Record<string, unknown>): PixelBuffer {
  const n = num(p.n, 12), [nx, ny] = (p.repeat as [number, number] | undefined) ?? [3, 3];
  let t: Grid = wrappedTile(createRng(num(p.seed, 4)), n, num(p.count, 4), 5);
  if (p.seam) t = withSeam(t);
  return fromGrid(repeatGrid(t.map((r) => r.map((v) => v + 1)), nx, ny), ['', '#4f7a3a', '#8fd05a', '#d9f0a0'].map((c, i) => (p.seam && i === 3 ? '#e0503a' : c)).slice(0, 4), 0, '#000000');
}

// --- UI
/** { mode: nine|stretch|tile, w?, h?, src?: 12, border?: 2 } a 9-slice box against the two common mistakes. */
export function renderFrame(p: Record<string, unknown>): PixelBuffer {
  const src = frameSource(num(p.src, 12), num(p.border, 2)), w = num(p.w, 40), h = num(p.h, 20), mode = str(p.mode, 'nine');
  const g = mode === 'stretch' ? stretchFrame(src, w, h) : mode === 'tile' ? tileFrame(src, w, h) : nineSlice(src, w, h, num(p.cut, 4));
  return fromGrid(g, ['', '#14101f', '#8fa8ff', '#3a3f66'], 1);
}
/** { text: "1234", gap?: 1, outline?: false, on?: stage|busy } 3x5 digits, optionally outlined. */
export function renderPixelText(p: Record<string, unknown>): PixelBuffer {
  let g = textGrid(str(p.text, '0123'), num(p.gap, 1), 2);
  if (p.outline) g = outlineText(g);
  const busy = p.on === 'busy';
  const buf = fromGrid(g, ['', '#ffffff', '#ffd84d', '#14101f'].slice(0, 4).map((c, i) => (i === 1 ? '#000000' : c)), 0, STAGE);
  if (busy) for (let y = 0; y < buf.height; y++) for (let x = 0; x < buf.width; x++) { const px = buf.get(x, y); if (px.rgb.every((v, i) => v === hexToRgb(STAGE)[i])) buf.set(x, y, (x + y) % 3 === 0 ? [120, 140, 90] : [90, 110, 70]); }
  return buf;
}
// --- backgrounds
/**
 * { mode: depth|flat|flipped|fog|single, sky?, near?, hero?: hex, heroX?, grey?: true, w?, h? } hill layers fading toward the sky colour.
 * depth: each layer closer to the viewer has more contrast; flat: all layers one colour; flipped: far layers stronger than near ones;
 * fog: every layer close to the sky; single: one ground layer (for separation figures). `hero` adds a figure standing on the ground.
 */
export function renderHills(p: Record<string, unknown>): PixelBuffer {
  const w = num(p.w, 56), h = num(p.h, 36), sky = str(p.sky, '#bcd8f0'), near = str(p.near, '#2f4a5a'), mode = str(p.mode, 'depth');
  const T: Record<string, number[]> = { depth: [0.28, 0.55, 0.85], flat: [0.6, 0.6, 0.6], flipped: [0.85, 0.55, 0.28], fog: [0.08, 0.16, 0.3] };
  const t = T[mode] ?? T.depth!;
  const shapes: [number, number, number, number][] = [[Math.round(h * 0.38), 3, 1, 0.5], [Math.round(h * 0.52), 3.5, 2, 2.1], [Math.round(h * 0.68), 3, 3, 4.2]];
  const layers: HillLayer[] = mode === 'single'
    ? [{ hex: near, base: Math.round(h * 0.3), amp: 1.5, freq: 1, phase: 1 }]
    : shapes.map(([base, amp, freq, phase], i) => ({ hex: mixHex(sky, near, t[i]!), base, amp, freq, phase }));
  const hero = p.hero ? { hex: str(p.hero, '#e04638'), x: num(p.heroX, 24), y: mode === 'single' ? Math.round(h * 0.4) : Math.round(h * 0.4) } : undefined;
  const img = renderScene({ w, h, sky, layers, ...(hero ? { figure: hero } : {}) });
  if (p.grey) for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const px = img.get(x, y); const g = hexToRgb(greyHex(rgbToHex(px.rgb as unknown as RGB))); img.set(x, y, g); }
  return img;
}
// --- animation
/**
 * { frames?: 7, d?: 6, apex?: 20, spacing?: ease|constant, squash?: true, w?: 64 } one hop of a ball drawn as frames in one picture,
 * alternating two tones so neighbouring frames can be told apart. `ease`: wide spacing near the ground, tight near the top.
 * `constant`: the same distance every frame (mechanical).
 */
export function renderBounceFrames(p: Record<string, unknown>): PixelBuffer {
  const n = num(p.frames, 7), d = num(p.d, 6), apex = num(p.apex, 20), w = num(p.w, 64);
  const hop = planHop(n, d, apex, w);
  const buf = new PixelBuffer(hop.w, hop.h);
  buf.fill(hexToRgb(STAGE));
  const ground = hexToRgb('#3a3f58'), tones = [hexToRgb('#f2d16b'), hexToRgb('#e08a4a')];
  for (let y = hop.groundY; y < hop.h; y++) for (let x = 0; x < hop.w; x++) buf.set(x, y, ground);
  const constant = str(p.spacing, 'ease') === 'constant', squash = p.squash !== false;
  hop.frames.forEach((f, i) => {
    const t = i / (n - 1);
    const height = constant ? apex * (1 - Math.abs(2 * t - 1)) : apex * 4 * t * (1 - t);
    const contact = i === 0 || i === n - 1;
    const rx = squash && contact ? f.rx : d / 2, ry = squash && contact ? f.ry : d / 2;
    const cy = hop.groundY - ry - height;
    for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry) + 1; y++) for (let x = Math.floor(f.cx - rx) - 1; x <= Math.ceil(f.cx + rx) + 1; x++) {
      if (((x + 0.5 - f.cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) buf.set(x, y, tones[i % 2]!);
    }
  });
  return buf;
}
void blank; void discMask; void maskPixels;
export const registerLessonFigures = (): void => {
  const reg = (id: string, fn: (p: Record<string, unknown>) => PixelBuffer): void => { if (!renderers.has(id)) renderers.register(id, fn as never); };
  reg('pixel-art', renderPixelArt); reg('lit-form', renderLitForm); reg('outline-form', renderOutlineForm); reg('crate', renderCrate); reg('character', renderCharacter);
  reg('dither', renderDitherFigure); reg('aa-disc', renderAaDisc); reg('clusters', renderClusterFigure); reg('material', renderMaterial); reg('tile-repeat', renderTileRepeat);
  reg('ui-frame', renderFrame); reg('pixel-text', renderPixelText); reg('hills', renderHills); reg('bounce-frames', renderBounceFrames);
};
registerLessonFigures();
