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
  /** Mutable so the exercise editor can recolour a slot or add one (`setPaletteColour`, `addPaletteColour`). */
  palette: string[];
  cells: number[];
  undo: number[][];
  redo: number[][];
}

export const MAX_EDITOR_SIZE = 32;

/** Canvas limit of the exercise editor; bigger canvases are drawn in an external editor. */
export const MAX_DRAW_SIZE = 64;

export function createEditor(w: number, h: number, palette: readonly string[], cells?: readonly number[], maxSize = MAX_EDITOR_SIZE): EditorState {
  if (w < 1 || h < 1 || w > maxSize || h > maxSize) throw new Error(`mini editor: bad size ${w}x${h}`);
  if (cells && cells.length !== w * h) throw new Error('mini editor: cells length must be w*h');
  if (cells?.some((c) => !Number.isInteger(c) || c < 0 || c > palette.length)) throw new Error('mini editor: cell outside the palette');
  return { w, h, palette: [...palette], cells: cells ? [...cells] : new Array<number>(w * h).fill(0), undo: [], redo: [] };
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

/** Paints a set of cells with one value as ONE undo step (shapes, fill). Cells outside the grid are ignored. */
export function paintCells(s: EditorState, cells: readonly (readonly [number, number])[], value: number): boolean {
  if (value < 0 || value > s.palette.length) return false;
  const before = [...s.cells];
  let changed = false;
  for (const [x, y] of cells) if (inGrid(s, x, y) && s.cells[y * s.w + x] !== value) { s.cells[y * s.w + x] = value; changed = true; }
  if (changed) { s.undo.push(before); s.redo = []; }
  return changed;
}

/** Corners of a rectangle drag, outline or filled. */
export function rectCells(x0: number, y0: number, x1: number, y1: number, filled: boolean): [number, number][] {
  const [ax, bx] = [Math.min(x0, x1), Math.max(x0, x1)], [ay, by] = [Math.min(y0, y1), Math.max(y0, y1)];
  const out: [number, number][] = [];
  for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) if (filled || x === ax || x === bx || y === ay || y === by) out.push([x, y]);
  return out;
}

/** The 4-connected region of equal cells around (x, y): what a bucket fill would paint. */
export function fillRegion(s: Pick<EditorState, 'w' | 'h' | 'cells'>, x: number, y: number): [number, number][] {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return [];
  const target = s.cells[y * s.w + x]!, seen = new Set<number>([y * s.w + x]), out: [number, number][] = [], stack: [number, number][] = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop()!;
    out.push([cx, cy]);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cx + dx, ny = cy + dy, i = ny * s.w + nx;
      if (nx >= 0 && ny >= 0 && nx < s.w && ny < s.h && !seen.has(i) && s.cells[i] === target) { seen.add(i); stack.push([nx, ny]); }
    }
  }
  return out;
}

/** Bucket fill with palette colour `value` (0 = erase region). One undo step. */
export function floodFill(s: EditorState, x: number, y: number, value: number): boolean {
  return paintCells(s, fillRegion(s, x, y), value);
}

/** Recolours a palette slot (every pixel using it changes, like indexed colour mode). Not part of undo. */
export function setPaletteColour(s: EditorState, slot: number, hex: string): boolean {
  if (slot < 1 || slot > s.palette.length || !/^#[0-9a-f]{6}$/i.test(hex) || s.palette[slot - 1] === hex.toLowerCase()) return false;
  s.palette[slot - 1] = hex.toLowerCase();
  return true;
}

/** Adds a slot (up to `max`); returns its 1-based index, or 0 when the palette is full or the colour invalid. */
export function addPaletteColour(s: EditorState, hex: string, max: number): number {
  if (s.palette.length >= max || !/^#[0-9a-f]{6}$/i.test(hex)) return 0;
  s.palette.push(hex.toLowerCase());
  return s.palette.length;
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
