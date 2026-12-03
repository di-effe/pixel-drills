import { PixelBuffer } from './buffer';
import { hexToRgb, hsvToRgb, rgbToHex, type RGB } from './colour';

/**
 * Pictures for module M00 (Setup & the medium): small original sprites shown at a display scale.
 *  - `scaled-sprite`: one sprite resized by any factor, nearest-neighbour or smoothed. A whole-number factor gives every
 *    source pixel the same square of screen pixels; a fractional one makes some pixels wider than others; smoothing
 *    blends neighbours into new colours.
 *  - `mixed-scene`: several sprites standing on the ground, each drawn at its own whole-number scale (the
 *    "mixed pixel sizes" mistake when one differs).
 * Sprites are 8x8 ASCII art. Keys: o outline, d dark, m mid, l light, h highlight (all from one hue),
 * w cream and c cork brown (fixed), anything else is transparent.
 */
export const SCALED_SPRITE = 'scaled-sprite';
export const MIXED_SCENE = 'mixed-scene';

export const SPRITES = {
  heart: ['.oo.oo..', 'ohmomdo.', 'ommmmdo.', 'ommmmdo.', '.ommdo..', '..odo...', '...o....', '........'],
  coin: ['..oooo..', '.ollmmo.', 'olhlmmdo', 'olllmmdo', 'ollmmmdo', 'olmmmddo', '.ommddo.', '..oooo..'],
  slime: ['........', '...oo...', '..ohmo..', '.ohmmmo.', '.omommo.', 'ommommdo', 'ommmmmdo', '.oooooo.'],
  key: ['........', '.ooo....', 'ohmmo...', 'om.moooo', 'ohmmmmmo', '.ooo.o.o', '........', '........'],
  mushroom: ['..oooo..', '.ohllmo.', 'ohlhlmmo', 'ommmmmdo', '.oooooo.', '..owwo..', '..owwo..', '..oooo..'],
  gem: ['........', '..oooo..', '.ohllmo.', 'ohllmmdo', '.omdddo.', '..omdo..', '...oo...', '........'],
  potion: ['...oo...', '...cc...', '..owwo..', '.ohmmmo.', 'ohmmmmdo', 'ommmmmdo', '.ommddo.', '..oooo..'],
  // Patterns: one-pixel stripes that repeat every 3 pixels. A fractional scale rounds in a 2-pixel rhythm (2.5x: 2, 3, 2, 3),
  // which never lines up with a 3-pixel pattern, so the same stripe comes out at different widths and the error is easy to see.
  scarf: ['oooooooo', 'dmldmldm', 'dmldmldm', 'dmldmldm', 'dmldmldm', 'dmldmldm', 'dmldmldm', 'oooooooo'],
  quilt: ['dmldmldm', 'mldmldml', 'ldmldmld', 'dmldmldm', 'mldmldml', 'ldmldmld', 'dmldmldm', 'mldmldml'],
  grate: ['oooooooo', 'ohhohhoh', 'ohhohhoh', 'oooooooo', 'ohhohhoh', 'ohhohhoh', 'oooooooo', 'ohhohhoh'],
} as const satisfies Record<string, readonly string[]>;
export type SpriteId = keyof typeof SPRITES;
export const SPRITE_IDS = Object.keys(SPRITES) as SpriteId[];
/** Patterned sprites (one-pixel stripes in a 3-pixel rhythm) where uneven pixels are easiest to see; the rest are objects. */
export const PATTERN_IDS: SpriteId[] = ['scarf', 'quilt', 'grate'];
export const OBJECT_IDS: SpriteId[] = SPRITE_IDS.filter((id) => !PATTERN_IDS.includes(id));
/** Plain names for prompts and explanations. */
export const SPRITE_NAMES: Record<SpriteId, string> = { heart: 'heart', coin: 'coin', slime: 'slime', key: 'key', mushroom: 'mushroom', gem: 'gem', potion: 'potion', scarf: 'striped scarf', quilt: 'striped quilt', grate: 'window grate' };

const hsv = (h: number, s: number, v: number): string => rgbToHex(hsvToRgb([((h % 360) + 360) % 360, s, v]));
/** The sprite palette for one hue: a dark outline, three body tones and a pale highlight, plus the fixed cream and cork. */
export function spritePalette(hue: number): Record<string, string> {
  return { o: hsv(hue + 10, 0.6, 0.18), d: hsv(hue + 8, 0.7, 0.42), m: hsv(hue, 0.65, 0.68), l: hsv(hue - 8, 0.45, 0.87), h: hsv(hue - 15, 0.12, 1), w: '#f0e6d0', c: '#8a5a36' };
}

/** A sprite as rows of colours (null = transparent), with empty rows and columns around it trimmed when `trim` is set. */
export function spriteCells(id: SpriteId, hue: number, trim = false): (string | null)[][] {
  const pal = spritePalette(hue);
  let rows = SPRITES[id].map((r) => [...r].map((ch) => pal[ch] ?? null));
  if (!trim) return rows;
  rows = rows.filter((r) => r.some(Boolean));
  const used = rows[0]!.map((_, x) => rows.some((r) => r[x]));
  const x0 = used.indexOf(true), x1 = used.lastIndexOf(true);
  return rows.map((r) => r.slice(x0, x1 + 1));
}

/** Output size of a resize by `factor` (rounded, at least 1). */
export const scaledSize = (n: number, factor: number): number => Math.max(1, Math.round(n * factor));

/**
 * Resize a grid of colours. Nearest-neighbour: each output pixel copies the source pixel its centre falls in.
 * Smooth: bilinear blend of the four nearest source pixels (transparent = `bg`), like a browser's default image scaling.
 */
export function resample(cells: (string | null)[][], factor: number, smooth: boolean, bg: string): RGB[][] {
  const h = cells.length, w = cells[0]!.length, ow = scaledSize(w, factor), oh = scaledSize(h, factor);
  const back = hexToRgb(bg);
  const at = (x: number, y: number): RGB => { const c = cells[Math.min(h - 1, Math.max(0, y))]![Math.min(w - 1, Math.max(0, x))]; return c ? hexToRgb(c) : back; };
  return Array.from({ length: oh }, (_, y) => Array.from({ length: ow }, (_, x): RGB => {
    const sx = (x + 0.5) * (w / ow), sy = (y + 0.5) * (h / oh);
    if (!smooth) return at(Math.floor(sx), Math.floor(sy));
    const fx = sx - 0.5, fy = sy - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const [a, b, c, d] = [at(x0, y0), at(x0 + 1, y0), at(x0, y0 + 1), at(x0 + 1, y0 + 1)];
    const mix = (i: number) => Math.round(a[i]! * (1 - tx) * (1 - ty) + b[i]! * tx * (1 - ty) + c[i]! * (1 - tx) * ty + d[i]! * tx * ty);
    return [mix(0), mix(1), mix(2)];
  }));
}

/**
 * Turn a grid of colours by `deg` degrees clockwise onto a square canvas big enough to hold it, the way an engine does
 * with nearest-neighbour sampling: each new pixel takes the colour of the old pixel its centre falls in. Quarter turns
 * are exact (pixels map one to one); any other angle has to pick pixels again, so some are doubled and some lost.
 */
export function rotateCells(cells: (string | null)[][], deg: number): (string | null)[][] {
  const h = cells.length, w = cells[0]!.length, turns = (((deg % 360) + 360) % 360) / 90;
  if (Number.isInteger(turns)) {
    let g = cells;
    for (let t = 0; t < turns; t++) g = g[0]!.map((_, x) => g.map((row) => row[x]!).reverse()); // 90 degrees clockwise
    return g;
  }
  const n = Math.ceil(Math.hypot(w, h)), a = (deg * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
    const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2; // turn the centre of the new pixel back into the old grid
    const sx = Math.floor(cos * dx + sin * dy + w / 2), sy = Math.floor(-sin * dx + cos * dy + h / 2);
    return cells[sy]?.[sx] ?? null;
  }));
}

export interface ScaledSpriteParams { sprite: SpriteId; hue?: number; factor?: number; smooth?: boolean; rotate?: number; bg?: string; pad?: number }
/** `{ sprite, hue?, factor?, smooth?, rotate?, bg?, pad? }`: the sprite (turned by `rotate` degrees clockwise) resized by `factor` (default 1) on a plain background. */
export function renderScaledSprite(p: ScaledSpriteParams): PixelBuffer {
  if (!(p.sprite in SPRITES)) throw new Error(`scaled-sprite: unknown sprite "${String(p.sprite)}"`);
  const bg = p.bg ?? '#2a2f45', pad = p.pad ?? 1;
  const cells = p.rotate ? rotateCells(spriteCells(p.sprite, p.hue ?? 0), p.rotate) : spriteCells(p.sprite, p.hue ?? 0);
  const px = resample(cells, p.factor ?? 1, p.smooth ?? false, bg);
  const buf = new PixelBuffer(px[0]!.length + 2 * pad, px.length + 2 * pad);
  buf.fill(hexToRgb(bg));
  px.forEach((row, y) => row.forEach((c, x) => buf.set(x + pad, y + pad, c)));
  return buf;
}

export interface SceneSprite { sprite: SpriteId; hue: number; k: number; x: number }
export interface MixedSceneParams { w: number; h: number; groundY: number; sky: string; ground: string; sprites: SceneSprite[] }
/** Bounding box of a sprite placed in a scene: it stands on `groundY`, trimmed art scaled by its whole number `k`. */
export function sceneBox(s: SceneSprite, groundY: number): { x: number; y: number; w: number; h: number } {
  const cells = spriteCells(s.sprite, s.hue, true);
  const w = cells[0]!.length * s.k, h = cells.length * s.k;
  return { x: s.x, y: groundY - h, w, h };
}
/** `{ w, h, groundY, sky, ground, sprites: [{ sprite, hue, k, x }] }`: sprites standing on a strip of ground. */
export function renderMixedScene(p: MixedSceneParams): PixelBuffer {
  const buf = new PixelBuffer(p.w, p.h);
  buf.fill(hexToRgb(p.sky));
  for (let y = p.groundY; y < p.h; y++) for (let x = 0; x < p.w; x++) buf.set(x, y, hexToRgb(p.ground));
  for (const s of p.sprites) {
    if (!Number.isInteger(s.k) || s.k < 1) throw new Error('mixed-scene: k must be a positive whole number');
    const cells = spriteCells(s.sprite, s.hue, true), box = sceneBox(s, p.groundY);
    cells.forEach((row, y) => row.forEach((c, x) => {
      if (!c) return;
      for (let dy = 0; dy < s.k; dy++) for (let dx = 0; dx < s.k; dx++) buf.set(box.x + x * s.k + dx, box.y + y * s.k + dy, hexToRgb(c));
    }));
  }
  return buf;
}

export const EDITOR_GRID = 'editor-grid';
export interface EditorGridParams { w: number; h: number; cell: number; zoom?: number; sprites?: { sprite: SpriteId; hue?: number; x: number; y: number }[] }
/**
 * `{ w, h, cell, zoom?, sprites? }`: a canvas as an editor shows it, for lesson pictures about grids. Transparency is the
 * usual grey checker, sprites are drawn at 1x at (x, y), and grid lines (one buffer pixel, drawn BETWEEN art pixels, like
 * an editor's) mark every `cell` art pixels. `cell: 1` is the pixel grid. Each art pixel is `zoom` buffer pixels (default 4).
 */
export function renderEditorGrid(p: EditorGridParams): PixelBuffer {
  const z = p.zoom ?? 4, cell = p.cell;
  if (!Number.isInteger(cell) || cell < 1 || !Number.isInteger(z) || z < 2) throw new Error('editor-grid: cell >= 1 and zoom >= 2, whole numbers');
  const art: (string | null)[][] = Array.from({ length: p.h }, () => new Array<string | null>(p.w).fill(null));
  for (const s of p.sprites ?? []) spriteCells(s.sprite, s.hue ?? 0).forEach((row, y) => row.forEach((c, x) => { if (c && art[s.y + y]?.[s.x + x] !== undefined) art[s.y + y]![s.x + x] = c; }));
  const buf = new PixelBuffer(p.w * z + 1, p.h * z + 1);
  const light = hexToRgb('#9a9aa6'), dark = hexToRgb('#7c7c88'), line = hexToRgb(cell === 1 ? '#3c3c48' : '#5ad1ff');
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const c = art[y]![x], col = c ? hexToRgb(c) : (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? dark : light; // checker in 2x2 art-pixel squares
    for (let dy = 0; dy < z; dy++) for (let dx = 0; dx < z; dx++) buf.set(x * z + dx, y * z + dy, col);
  }
  for (let x = 0; x <= p.w; x += cell) for (let y = 0; y < buf.height; y++) buf.set(Math.min(x * z, buf.width - 1), y, line);
  for (let y = 0; y <= p.h; y += cell) for (let x = 0; x < buf.width; x++) buf.set(x, Math.min(y * z, buf.height - 1), line);
  return buf;
}
