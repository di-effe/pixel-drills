import type { Exercise } from '../core/schemas';
import type { PaletteLookup } from './run';
import type { PixelImage } from '../core/registry';
import { hexAt, isOpaque } from '../graders/analysis/palette';
import { MAX_DRAW_SIZE } from '../ui/mini-editor-model';

/**
 * How the in-app drawing editor is set up for one exercise (pure, no DOM):
 *  - `palette: <file>.yaml`  -> a fixed palette from the file, no editing;
 *  - `palette: any, max N colours` -> free colours, up to N (default 16 when the text has no number).
 * Canvases larger than `MAX_DRAW_SIZE` are not offered: they are drawn in an external editor. Nor are exercises
 * checked by `integer-scale`: they practise a scaled export, and the built-in editor saves at 1x only.
 */
export interface EditorConfig {
  available: boolean;
  /** Why the editor is not offered. */
  reason?: string;
  w: number;
  h: number;
  /** Fixed palette colours (hex), or undefined for free colours. */
  fixed?: string[];
  /** Most colours the palette may hold. */
  max: number;
  /** Starting colours for a free palette (darkest to lightest). */
  start: string[];
}

const START = ['#1b1b24', '#5a5a6e', '#a3a3b8', '#f0f0f5'];
const MAX_FREE = 32;

export function editorConfig(ex: Pick<Exercise, 'canvas' | 'palette'> & { autoChecks?: { grader: string }[] }, palettes: PaletteLookup): EditorConfig {
  const { w, h } = ex.canvas;
  const base = { w, h, max: 16, start: START.slice(0, 4) };
  if (ex.autoChecks?.some((c) => c.grader === 'integer-scale')) return { ...base, available: false, reason: 'This exercise checks a scaled-up export, which the built-in editor cannot make (it saves at 1x). Use an external editor for this one.' };
  if (w > MAX_DRAW_SIZE || h > MAX_DRAW_SIZE) return { ...base, available: false, reason: `This canvas is ${w}×${h}. The built-in editor handles up to ${MAX_DRAW_SIZE}×${MAX_DRAW_SIZE}: use an external editor for this one.` };
  const ref = (ex.palette ?? '').trim().split('#')[0]!; // a `#name` fragment (a ramp inside the file) is ignored
  if (ref.endsWith('.yaml')) {
    const pal = palettes(ref.replace(/^\//, ''));
    if (!pal || !pal.colours.length) return { ...base, available: false, reason: `Palette "${ref}" was not found.` };
    return { ...base, available: true, fixed: pal.colours.map((c) => c.toLowerCase()), max: pal.colours.length, start: [] };
  }
  const m = /max\s+(\d+)/i.exec(ref);
  const max = Math.min(MAX_FREE, Math.max(1, m ? Number(m[1]) : 16));
  return { ...base, available: true, max, start: START.slice(0, Math.min(4, max)) };
}

/** What is stored between visits so a half-finished drawing survives a reload. */
export interface Draft { w: number; h: number; palette: string[]; cells: number[] }
export const draftKey = (exerciseId: string): string => `pixel-drills:draft:${exerciseId}`;
export const draftToJson = (d: Draft): string => JSON.stringify(d);
export function draftFromJson(json: string | null, want: { w: number; h: number; max: number }): Draft | undefined {
  if (!json) return undefined;
  try {
    const d = JSON.parse(json) as Partial<Draft>;
    if (d.w !== want.w || d.h !== want.h || !Array.isArray(d.palette) || !Array.isArray(d.cells)) return undefined;
    if (d.cells.length !== want.w * want.h || d.palette.length > want.max || d.palette.length < 1) return undefined;
    if (!d.palette.every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))) return undefined;
    if (!d.cells.every((c) => Number.isInteger(c) && c >= 0 && c <= d.palette!.length)) return undefined;
    return d as Draft;
  } catch { return undefined; }
}

/**
 * Turns an imported PNG into editor cells. Free palette: the image's colours (in order of first appearance) become
 * the palette, provided there are at most `max`. Fixed palette: every opaque pixel must be one of its colours.
 * Transparent pixels (alpha < 128) become empty cells.
 */
export function imageToCells(img: PixelImage, cfg: Pick<EditorConfig, 'w' | 'h' | 'max' | 'fixed'>): { ok: true; palette: string[]; cells: number[] } | { ok: false; error: string } {
  if (img.width !== cfg.w || img.height !== cfg.h) return { ok: false, error: `The image is ${img.width}×${img.height}, the canvas is ${cfg.w}×${cfg.h}.` };
  const palette = cfg.fixed ? [...cfg.fixed] : [];
  const cells: number[] = [];
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    if (!isOpaque(img, x, y)) { cells.push(0); continue; }
    const hex = hexAt(img, x, y)!.toLowerCase();
    let i = palette.indexOf(hex);
    if (i < 0) {
      if (cfg.fixed) return { ok: false, error: `The image uses ${hex}, which is not in this exercise's palette.` };
      if (palette.length >= cfg.max) return { ok: false, error: `The image has more than ${cfg.max} colours.` };
      palette.push(hex); i = palette.length - 1;
    }
    cells.push(i + 1);
  }
  return { ok: true, palette: palette.length ? palette : ['#1b1b24'], cells };
}
