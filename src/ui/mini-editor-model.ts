import { PixelBuffer } from '../render/buffer';
import { hexToRgb } from '../render/colour';

/**
 * Pure model of the in-app mini editor (no DOM), so the editing rules can be tested.
 * A grid of cells: 0 = empty (transparent), k >= 1 = palette[k - 1]. Every edit goes through `apply`,
 * which keeps an undo/redo history of whole-grid snapshots (grids are at most 32x32, so this is cheap).
 */
export interface EditorState {
  readonly w: number;
  readonly h: number;
  readonly palette: readonly string[];
  cells: number[];
  undo: number[][];
  redo: number[][];
}

export const MAX_EDITOR_SIZE = 32;

export function createEditor(w: number, h: number, palette: readonly string[], cells?: readonly number[]): EditorState {
  if (w < 1 || h < 1 || w > MAX_EDITOR_SIZE || h > MAX_EDITOR_SIZE) throw new Error(`mini editor: bad size ${w}x${h}`);
  if (cells && cells.length !== w * h) throw new Error('mini editor: cells length must be w*h');
  if (cells?.some((c) => !Number.isInteger(c) || c < 0 || c > palette.length)) throw new Error('mini editor: cell outside the palette');
  return { w, h, palette, cells: cells ? [...cells] : new Array<number>(w * h).fill(0), undo: [], redo: [] };
}

export const inGrid = (s: EditorState, x: number, y: number): boolean => x >= 0 && y >= 0 && x < s.w && y < s.h;

/** Sets one cell (0 erases). Returns true when something changed; a no-op edit leaves no undo step. */
export function setCell(s: EditorState, x: number, y: number, value: number): boolean {
  if (!inGrid(s, x, y) || value < 0 || value > s.palette.length) return false;
  const i = y * s.w + x;
  if (s.cells[i] === value) return false;
  s.undo.push([...s.cells]);
  s.redo = [];
  s.cells[i] = value;
  return true;
}

/** Cells on the straight path between two points (Bresenham), so a fast drag leaves no gaps. */
export function pathBetween(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const out: [number, number][] = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    out.push([x, y]);
    if (x === x1 && y === y1) return out;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

/** One stroke = one undo step: paints/erases every cell on the path. */
export function stroke(s: EditorState, from: [number, number], to: [number, number], value: number): boolean {
  const before = [...s.cells];
  const path = pathBetween(from[0], from[1], to[0], to[1]).filter(([x, y]) => inGrid(s, x, y));
  let changed = false;
  for (const [x, y] of path) if (value >= 0 && value <= s.palette.length && s.cells[y * s.w + x] !== value) { s.cells[y * s.w + x] = value; changed = true; }
  if (changed) { s.undo.push(before); s.redo = []; }
  return changed;
}

export function undo(s: EditorState): boolean {
  const prev = s.undo.pop();
  if (!prev) return false;
  s.redo.push(s.cells);
  s.cells = prev;
  return true;
}
export function redo(s: EditorState): boolean {
  const next = s.redo.pop();
  if (!next) return false;
  s.undo.push(s.cells);
  s.cells = next;
  return true;
}
/** Back to a given starting grid, as one undoable step. */
export function reset(s: EditorState, cells: readonly number[]): boolean {
  if (s.cells.every((c, i) => c === cells[i])) return false;
  s.undo.push(s.cells); s.redo = [];
  s.cells = [...cells];
  return true;
}

/** The drawing as an image with transparent empty cells: what the graders analyse. */
export function toImage(s: Pick<EditorState, 'w' | 'h' | 'palette' | 'cells'>): PixelBuffer {
  const buf = new PixelBuffer(s.w, s.h);
  s.cells.forEach((c, i) => { if (c > 0) buf.set(i % s.w, Math.floor(i / s.w), hexToRgb(s.palette[c - 1]!)); });
  return buf;
}

/** The drawing on a stage colour, for display. */
export function toDisplay(s: Pick<EditorState, 'w' | 'h' | 'palette' | 'cells'>, bg: string): PixelBuffer {
  const buf = new PixelBuffer(s.w, s.h);
  buf.fill(hexToRgb(bg));
  s.cells.forEach((c, i) => { if (c > 0) buf.set(i % s.w, Math.floor(i / s.w), hexToRgb(s.palette[c - 1]!)); });
  return buf;
}
