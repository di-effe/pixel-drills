import type { PixelImage, QuestionUi } from '../core/registry';
import { draftFromJson, draftKey, draftToJson, imageToCells, type EditorConfig } from '../exercises/editor-config';
import { PixelBuffer } from '../render/buffer';
import { hexToRgb } from '../render/colour';
import { el } from './dom';
import { pixelFigureEx } from './figure';
import {
  MAX_DRAW_SIZE, addPaletteColour, createEditor, floodFill, inGrid, paintCells, pathBetween, rectCells, redo,
  setPaletteColour, stroke, toImage, undo, type EditorState,
} from './mini-editor-model';

/**
 * The exercise drawing editor: a small, optional pixel editor for exercises up to 64x64, so a beginner can start
 * without installing anything. Tools: pencil, eraser, line, rectangle, filled rectangle, bucket fill, eyedropper.
 * Free palettes (`palette: any, max N colours`) are editable: recolouring a slot recolours its pixels, like indexed
 * mode in a desktop editor. The drawing is kept as a draft in localStorage and can be imported from / exported to PNG.
 * Keys (canvas focused): arrows move, Space applies the tool, Backspace erases, 1-9 colour, P E L R F B I tools,
 * G grid, U undo, Y redo, Escape cancels a shape.
 */
type Tool = 'pencil' | 'eraser' | 'line' | 'rect' | 'frect' | 'fill' | 'pick';
const TOOLS: { id: Tool; label: string; key: string }[] = [
  { id: 'pencil', label: 'Pencil', key: 'p' }, { id: 'eraser', label: 'Eraser', key: 'e' }, { id: 'line', label: 'Line', key: 'l' },
  { id: 'rect', label: 'Rectangle', key: 'r' }, { id: 'frect', label: 'Filled rect', key: 'f' }, { id: 'fill', label: 'Fill', key: 'b' },
  { id: 'pick', label: 'Pick colour', key: 'i' },
];
const SHAPES = new Set<Tool>(['line', 'rect', 'frect']);

export interface DrawEditor {
  root: HTMLElement;
  /** The drawing as an image (empty cells transparent) and as a PNG data URL. */
  snapshot(): { image: PixelBuffer; dataUrl: string };
  destroy(): void;
}

export interface DrawEditorOptions {
  exerciseId: string;
  config: EditorConfig;
  ui: QuestionUi;
  /** Called by "Check my drawing". */
  onCheck: (image: PixelBuffer, dataUrl: string) => void;
  decode: (file: File) => Promise<PixelImage>;
}

export function pngDataUrl(buf: PixelBuffer): string {
  const c = document.createElement('canvas');
  c.width = buf.width; c.height = buf.height;
  c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(buf.data), buf.width, buf.height), 0, 0);
  return c.toDataURL('image/png');
}

const CHECKER: [string, string] = ['#7a7a82', '#85858d'];

export function mountDrawEditor(opts: DrawEditorOptions): DrawEditor {
  const { config: cfg, ui } = opts;
  const key = draftKey(opts.exerciseId);
  let ed: EditorState = createEditor(cfg.w, cfg.h, cfg.fixed ?? cfg.start, undefined, MAX_DRAW_SIZE);
  try {
    const d = draftFromJson(localStorage.getItem(key), cfg);
    if (d && (!cfg.fixed || d.palette.join() === cfg.fixed.join())) ed = createEditor(cfg.w, cfg.h, d.palette, d.cells, MAX_DRAW_SIZE);
  } catch { /* storage unavailable: start empty */ }

  let tool: Tool = 'pencil', slot = 1, showGrid = true, cursor = { x: Math.floor(cfg.w / 2), y: Math.floor(cfg.h / 2) }, showCursor = false;
  let drag: { x: number; y: number; value: number; undoLen: number } | undefined;
  let shape: { ax: number; ay: number; x: number; y: number } | undefined;

  const display = (): PixelBuffer => {
    const b = new PixelBuffer(cfg.w, cfg.h);
    for (let y = 0; y < cfg.h; y++) for (let x = 0; x < cfg.w; x++) {
      const c = ed.cells[y * cfg.w + x]!;
      b.set(x, y, hexToRgb(c ? ed.palette[c - 1]! : CHECKER[(x + y) % 2]!));
    }
    return b;
  };
  const buf = display();
  const toolValue = (): number => (tool === 'eraser' ? 0 : slot);
  const previewCells = (): [number, number][] => {
    if (!shape) return [];
    if (tool === 'line') return pathBetween(shape.ax, shape.ay, shape.x, shape.y);
    return rectCells(shape.ax, shape.ay, shape.x, shape.y, tool === 'frect');
  };

  const fig = pixelFigureEx(buf, ui, Math.min(640, window.innerWidth - 56), (ctx, k) => {
    if (showGrid && k >= 6) {
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath();
      for (let i = 1; i < cfg.w; i++) { ctx.moveTo(i * k + 0.5, 0); ctx.lineTo(i * k + 0.5, cfg.h * k); }
      for (let j = 1; j < cfg.h; j++) { ctx.moveTo(0, j * k + 0.5); ctx.lineTo(cfg.w * k, j * k + 0.5); }
      ctx.stroke();
    }
    if (shape) { // live preview of a line or rectangle: the tool colour, slightly see-through
      ctx.fillStyle = slot > 0 && tool !== 'eraser' ? ed.palette[slot - 1]! : '#ffffff';
      ctx.globalAlpha = 0.75;
      for (const [x, y] of previewCells()) if (inGrid(ed, x, y)) ctx.fillRect(x * k, y * k, k, k);
      ctx.globalAlpha = 1;
    }
    if (showCursor) { ctx.strokeStyle = '#ffd400'; ctx.lineWidth = Math.max(2, Math.floor(k / 4)); ctx.strokeRect(cursor.x * k, cursor.y * k, k, k); }
  });
  const canvas = fig.canvas;
  canvas.tabIndex = 0;
  canvas.classList.add('clickable');
  canvas.setAttribute('aria-label', 'Drawing canvas. Arrow keys move the cursor, Space uses the tool, Backspace erases.');

  const save = (): void => { try { localStorage.setItem(key, draftToJson({ w: cfg.w, h: cfg.h, palette: ed.palette, cells: ed.cells })); } catch { /* ignore */ } };
  const status = el('p', { class: 'note', 'aria-live': 'polite' }, 'Draw on the canvas. Your drawing is kept in this browser until you clear it.');
  const sync = (): void => { buf.data.set(display().data); fig.redraw(); save(); };

  // --- palette and tools
  const swatchBox = el('div', { class: 'tools', role: 'group', 'aria-label': 'Palette' });
  const colourInput = el('input', { type: 'color', 'aria-label': 'Edit the selected colour', class: 'colour-input' }) as HTMLInputElement;
  const addBtn = el('button', { type: 'button', class: 'tool-btn', onclick: () => {
    const n = addPaletteColour(ed, ed.palette[slot - 1] ?? '#808080', cfg.max);
    if (n) { slot = n; if (tool === 'eraser') tool = 'pencil'; drawBars(); sync(); status.textContent = `Colour ${n} added: change it with the colour box.`; }
  } }, 'Add colour');
  const swatchBtns: HTMLButtonElement[] = [];
  const toolBox = el('div', { class: 'tools editor-tools', role: 'toolbar', 'aria-label': 'Drawing tools' });
  function drawBars(): void {
    swatchBtns.length = 0;
    swatchBox.replaceChildren(...ed.palette.map((hex, i) => {
      const b = el('button', { type: 'button', class: 'tool-btn swatch-btn', title: `Colour ${i + 1} (${i + 1})`, 'aria-label': `Colour ${i + 1}: ${hex}`, onclick: () => { slot = i + 1; if (tool === 'eraser' || tool === 'pick') tool = 'pencil'; drawBars(); } },
        el('span', { class: 'swatch', style: `background:${hex}` }));
      b.setAttribute('aria-pressed', String(slot === i + 1));
      swatchBtns.push(b);
      return b;
    }));
    colourInput.value = ed.palette[slot - 1] ?? '#000000';
    colourInput.hidden = !!cfg.fixed;
    addBtn.hidden = !!cfg.fixed || ed.palette.length >= cfg.max;
    toolBox.replaceChildren(...TOOLS.map((t) => {
      const b = el('button', { type: 'button', class: 'tool-btn', title: `${t.label} (${t.key.toUpperCase()})`, onclick: () => { tool = t.id; shape = undefined; drawBars(); fig.redraw(); } }, `${t.label} (${t.key.toUpperCase()})`);
      b.setAttribute('aria-pressed', String(tool === t.id));
      return b;
    }));
  }
  colourInput.addEventListener('input', () => { if (setPaletteColour(ed, slot, colourInput.value)) { drawBars(); sync(); } });
  drawBars();

  // --- pointer
  const cellAt = (e: MouseEvent): { x: number; y: number } => {
    const r = canvas.getBoundingClientRect();
    return { x: Math.floor(((e.clientX - r.left) / r.width) * cfg.w), y: Math.floor(((e.clientY - r.top) / r.height) * cfg.h) };
  };
  const pickAt = (x: number, y: number): void => {
    const c = ed.cells[y * cfg.w + x]!;
    if (c > 0) { slot = c; tool = 'pencil'; } else tool = 'eraser';
    drawBars(); fig.redraw();
  };
  const commitShape = (): void => {
    if (!shape) return;
    const cells = previewCells();
    shape = undefined;
    if (paintCells(ed, cells, toolValue())) sync(); else fig.redraw();
  };
  canvas.addEventListener('pointerdown', (e) => {
    const c = cellAt(e);
    if (!inGrid(ed, c.x, c.y)) return;
    cursor = c; canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); e.preventDefault();
    if (tool === 'pick') { pickAt(c.x, c.y); return; }
    if (tool === 'fill') { if (floodFill(ed, c.x, c.y, e.button === 2 ? 0 : slot)) sync(); return; }
    if (SHAPES.has(tool)) { shape = { ax: c.x, ay: c.y, x: c.x, y: c.y }; fig.redraw(); return; }
    const value = e.button === 2 ? 0 : toolValue();
    drag = { x: c.x, y: c.y, value, undoLen: ed.undo.length };
    const before = [...ed.cells];
    if (ed.cells[c.y * cfg.w + c.x] !== value) { ed.undo.push(before); ed.redo = []; ed.cells[c.y * cfg.w + c.x] = value; sync(); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const c = cellAt(e);
    if (shape) { if (c.x !== shape.x || c.y !== shape.y) { shape = { ...shape, x: Math.min(cfg.w - 1, Math.max(0, c.x)), y: Math.min(cfg.h - 1, Math.max(0, c.y)) }; fig.redraw(); } return; }
    if (!drag || (c.x === drag.x && c.y === drag.y)) return;
    if (stroke(ed, [drag.x, drag.y], [c.x, c.y], drag.value)) sync();
    drag = { ...drag, x: c.x, y: c.y };
  });
  const end = (): void => {
    if (shape) commitShape();
    // One drag = one undo step: keep only the oldest snapshot pushed since the pointer went down.
    if (drag && ed.undo.length > drag.undoLen + 1) ed.undo.splice(drag.undoLen + 1);
    drag = undefined;
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('focus', () => { showCursor = true; fig.redraw(); });
  canvas.addEventListener('blur', () => { showCursor = false; fig.redraw(); });

  // --- keyboard
  canvas.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const done = (): void => e.preventDefault();
    const arrows: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
    if (arrows[k]) {
      cursor = { x: Math.min(cfg.w - 1, Math.max(0, cursor.x + arrows[k]![0])), y: Math.min(cfg.h - 1, Math.max(0, cursor.y + arrows[k]![1])) };
      if (shape) shape = { ...shape, x: cursor.x, y: cursor.y };
      status.textContent = `Cursor at column ${cursor.x + 1}, row ${cursor.y + 1}.`;
      fig.redraw(); return done();
    }
    if (/^[1-9]$/.test(k) && Number(k) <= ed.palette.length) { slot = Number(k); if (tool === 'eraser' || tool === 'pick') tool = 'pencil'; drawBars(); fig.redraw(); return done(); }
    const t = TOOLS.find((x) => x.key === k);
    if (t) { tool = t.id; shape = undefined; drawBars(); fig.redraw(); return done(); }
    if (k === 'g') { showGrid = !showGrid; fig.redraw(); return done(); }
    if (k === 'u') { if (undo(ed)) sync(); return done(); }
    if (k === 'y') { if (redo(ed)) sync(); return done(); }
    if (k === 'escape') { shape = undefined; fig.redraw(); return done(); }
    if (k === 'backspace' || k === 'delete') { if (paintCells(ed, [[cursor.x, cursor.y]], 0)) sync(); return done(); }
    if (k === ' ') {
      if (tool === 'pick') pickAt(cursor.x, cursor.y);
      else if (tool === 'fill') { if (floodFill(ed, cursor.x, cursor.y, slot)) sync(); }
      else if (SHAPES.has(tool)) { if (shape) commitShape(); else { shape = { ax: cursor.x, ay: cursor.y, x: cursor.x, y: cursor.y }; status.textContent = 'Start point set: move the cursor and press Space again.'; fig.redraw(); } }
      else { const v = toolValue(); if (paintCells(ed, [[cursor.x, cursor.y]], tool === 'pencil' && ed.cells[cursor.y * cfg.w + cursor.x] === v ? 0 : v)) sync(); }
      return done();
    }
  });

  // --- actions
  const snapshot = (): { image: PixelBuffer; dataUrl: string } => { const image = toImage(ed); return { image, dataUrl: pngDataUrl(image) }; };
  const fileInput = el('input', { type: 'file', accept: 'image/png', class: 'sr-only', 'aria-label': 'Import a PNG into the editor' }) as HTMLInputElement;
  fileInput.addEventListener('change', async () => {
    const f = fileInput.files?.[0]; fileInput.value = '';
    if (!f) return;
    try {
      const r = imageToCells(await opts.decode(f), cfg);
      if (!r.ok) { status.textContent = `Could not import: ${r.error}`; return; }
      ed = createEditor(cfg.w, cfg.h, r.palette, r.cells, MAX_DRAW_SIZE); slot = 1; shape = undefined;
      drawBars(); sync(); status.textContent = 'PNG imported. You can keep drawing on it.';
    } catch (e) { status.textContent = `Could not read that file: ${(e as Error).message}`; }
  });
  const clearAll = (): void => {
    if (!ed.cells.some((c) => c > 0)) return;
    ed.undo.push([...ed.cells]); ed.redo = []; ed.cells = new Array<number>(cfg.w * cfg.h).fill(0);
    sync(); status.textContent = 'Canvas cleared. Undo (U) brings it back.';
  };
  const button = (label: string, fn: () => void, cls = 'tool-btn'): HTMLButtonElement => el('button', { type: 'button', class: cls, onclick: fn }, label);
  const actions = el('div', { class: 'tools' },
    button('Undo (U)', () => { if (undo(ed)) sync(); }), button('Redo (Y)', () => { if (redo(ed)) sync(); }),
    button('Grid (G)', () => { showGrid = !showGrid; fig.redraw(); }), button('Clear', clearAll),
    button('Import PNG', () => fileInput.click()),
    button('Download PNG', () => {
      const { dataUrl } = snapshot();
      const a = el('a', { href: dataUrl, download: `${opts.exerciseId}.png` }); document.body.append(a); a.click(); a.remove();
    }));
  const check = button('Check my drawing', () => {
    const s = snapshot();
    if (!ed.cells.some((c) => c > 0)) { status.textContent = 'The canvas is empty. Draw something first.'; return; }
    opts.onCheck(s.image, s.dataUrl);
  }, 'next-btn');

  const root = el('div', { class: 'draw-editor' },
    el('p', { class: 'note' }, `Canvas ${cfg.w}×${cfg.h}. ${cfg.fixed ? 'Fixed palette for this exercise.' : `Up to ${cfg.max} colour${cfg.max === 1 ? '' : 's'}: pick a swatch, then change it with the colour box.`}`),
    toolBox, el('div', { class: 'tools' }, swatchBox, colourInput, addBtn), fig.root, actions, fileInput, status, check);
  return { root, snapshot, destroy: () => { drag = undefined; shape = undefined; } };
}
