import { graders, type GradeResult, type QuestionTypeDef } from '../core/registry';
import type { QuestionInstance } from '../core/types';
import '../graders';
import { el } from '../ui/dom';
import { pixelFigureEx } from '../ui/figure';
import { createEditor, inGrid, redo, reset, setCell, stroke, toDisplay, toImage, undo, type EditorState } from '../ui/mini-editor-model';

/**
 * `fix-pixels`: a mini pixel editor on a small grid with a fixed palette. The learner repairs a drawing; the
 * result is judged by the same graders the PNG exercises use, so "fixed" means what the lessons say it means.
 *
 * payload = { w, h, bg, palette: hex[], cells: number[] }   cells: 0 empty, k = palette[k-1]
 * answer  = { checks: [{ grader, ...spec }], minPixels? }    every check must pass; `minPixels` stops "fixing" by
 *           deleting the drawing. The answer submitted is the edited cells (number[]).
 * Wrong results are explained via `explain.perOption[<kind>]` where kind = the mark kinds the graders report
 * (`jaggy`, `double`, `orphan`, `other`) plus `empty` (too few pixels) and `unchanged`.
 */
export interface FixPixelsPayload { w: number; h: number; bg: string; palette: string[]; cells: number[] }
export interface FixPixelsAnswer {
  checks: ({ grader: string } & Record<string, unknown>)[];
  minPixels?: number;
  /** One known-good repair (cells), so a drill is provably solvable. Not shown to the learner. */
  solution?: number[];
}
export interface FixReport { pass: boolean; messages: string[]; marks: NonNullable<GradeResult['marks']>; kinds: string[] }

/** Pure: run the answer's checks on an edited grid. */
export function gradeEdit(q: Pick<QuestionInstance, 'payload' | 'answer'>, cells: readonly number[]): FixReport {
  const p = q.payload as FixPixelsPayload, a = q.answer as FixPixelsAnswer;
  const img = toImage({ w: p.w, h: p.h, palette: p.palette, cells: [...cells] });
  const messages: string[] = [], kinds = new Set<string>();
  let marks: FixReport['marks'] = [];
  let pass = true;
  const drawn = cells.filter((c) => c > 0).length;
  if (a.minPixels !== undefined && drawn < a.minPixels) {
    pass = false; kinds.add('empty');
    messages.push(`Too little is left: ${drawn} pixels, at least ${a.minPixels} expected. Repair the drawing, don't delete it.`);
  } else {
    for (const { grader, ...spec } of a.checks) {
      const r = graders.get(grader)(img, spec);
      if (!r.pass) { pass = false; messages.push(...r.messages); marks = marks.concat(r.marks ?? []); for (const m of r.marks ?? []) kinds.add(m.kind); if (!r.marks?.length) kinds.add('other'); }
    }
  }
  // Untouched drawing: the useful feedback is "find the flaw", whatever the graders also say. Marks stay, so reveal circles it.
  if (cells.every((c, i) => c === p.cells[i])) return { pass: false, messages: ['Nothing was changed. The drawing has a flaw to repair.', ...messages], marks, kinds: ['unchanged'] };
  return { pass, messages, marks, kinds: [...kinds] };
}

export const fixPixels: QuestionTypeDef = {
  id: 'fix-pixels',
  check: (q, chosen) => Array.isArray(chosen) && chosen.length === (q.payload as FixPixelsPayload).cells.length && gradeEdit(q, chosen as number[]).pass,
  choiceKeys: (q, chosen) => gradeEdit(q, chosen as number[]).kinds,
  mount(host, q, ui) {
    const p = q.payload as FixPixelsPayload;
    const ed: EditorState = createEditor(p.w, p.h, p.palette, p.cells);
    let tool = 1; // 0 = eraser, k = palette colour k
    let cursor = { x: Math.floor(p.w / 2), y: Math.floor(p.h / 2) };
    let showCursor = false, revealed = false, report: FixReport | undefined;
    let drag: { x: number; y: number; value: number; undoLen: number } | undefined;

    const buf = toDisplay(ed, p.bg);
    const fig = pixelFigureEx(buf, ui, Math.min(384, window.innerWidth - 56), (ctx, k) => {
      ctx.lineWidth = Math.max(1, Math.floor(k / 6));
      if (k >= 6) {
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        for (let i = 1; i < p.w; i++) { ctx.moveTo(i * k + 0.5, 0); ctx.lineTo(i * k + 0.5, p.h * k); }
        for (let j = 1; j < p.h; j++) { ctx.moveTo(0, j * k + 0.5); ctx.lineTo(p.w * k, j * k + 0.5); }
        ctx.stroke();
      }
      if (revealed && report) for (const m of report.marks) { // problem pixels circled: jaggy orange, double yellow, orphan red
        ctx.strokeStyle = m.kind === 'jaggy' ? '#ff9a2e' : m.kind === 'double' ? '#ffd400' : '#ff4d5e';
        ctx.lineWidth = Math.max(2, Math.floor(k / 4));
        ctx.beginPath(); ctx.arc((m.x + 0.5) * k, (m.y + 0.5) * k, k * 0.8, 0, Math.PI * 2); ctx.stroke();
      }
      if (showCursor && !revealed) { ctx.strokeStyle = '#ffd400'; ctx.lineWidth = Math.max(2, Math.floor(k / 4)); ctx.strokeRect(cursor.x * k, cursor.y * k, k, k); }
    });
    // The figure draws `buf`: copy the live grid into it, then redraw.
    const sync = (): void => { buf.data.set(toDisplay(ed, p.bg).data); fig.redraw(); };
    const canvas = fig.canvas;
    canvas.tabIndex = 0;
    canvas.classList.add('clickable');
    canvas.setAttribute('aria-label', 'Mini editor grid. Arrow keys move the cursor, Space draws, Backspace erases.');

    const status = el('p', { class: 'note', 'aria-live': 'polite' }, 'Repair the drawing, then press Check (Enter).');
    const toolBtns: HTMLButtonElement[] = [];
    const tools: { label: string; value: number; swatch?: string }[] = [
      ...p.palette.map((hex, i) => ({ label: `Colour ${i + 1} (${i + 1})`, value: i + 1, swatch: hex })),
      { label: 'Eraser (E)', value: 0 },
    ];
    const syncTools = (): void => toolBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(tools[i]!.value === tool)));
    const pick = (v: number): void => { tool = v; syncTools(); };
    for (const t of tools) {
      const b = el('button', { type: 'button', class: 'tool-btn swatch-btn', 'aria-label': t.label, title: t.label, onclick: () => pick(t.value) },
        t.swatch ? el('span', { class: 'swatch', style: `background:${t.swatch}` }) : null, t.swatch ? null : 'Eraser (E)');
      toolBtns.push(b);
    }
    syncTools();
    const undoBtn = el('button', { type: 'button', class: 'tool-btn', onclick: () => { if (undo(ed)) sync(); } }, 'Undo (U)');
    const redoBtn = el('button', { type: 'button', class: 'tool-btn', onclick: () => { if (redo(ed)) sync(); } }, 'Redo (Y)');
    const resetBtn = el('button', { type: 'button', class: 'tool-btn', onclick: () => { if (reset(ed, p.cells)) sync(); } }, 'Reset');
    const checkBtn = el('button', { type: 'button', class: 'next-btn', onclick: () => submit() }, 'Check (Enter)');
    const bar = el('div', { class: 'tools editor-tools', role: 'toolbar', 'aria-label': 'Editor tools' }, ...toolBtns, undoBtn, redoBtn, resetBtn);

    function submit(): void { if (!revealed) ui.submit([...ed.cells]); }
    const cellAt = (e: MouseEvent): { x: number; y: number } => {
      const r = canvas.getBoundingClientRect();
      return { x: Math.floor(((e.clientX - r.left) / r.width) * p.w), y: Math.floor(((e.clientY - r.top) / r.height) * p.h) };
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (revealed) return;
      const c = cellAt(e);
      if (!inGrid(ed, c.x, c.y)) return;
      cursor = c;
      canvas.setPointerCapture(e.pointerId);
      // Right button or the eraser tool erases; clicking a cell already in the tool colour also erases it (toggle).
      const value = e.button === 2 ? 0 : tool > 0 && ed.cells[c.y * p.w + c.x] === tool ? 0 : tool;
      drag = { x: c.x, y: c.y, value, undoLen: ed.undo.length };
      if (setCell(ed, c.x, c.y, value)) sync(); else fig.redraw();
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || revealed) return;
      const c = cellAt(e);
      if (c.x === drag.x && c.y === drag.y) return;
      if (stroke(ed, [drag.x, drag.y], [c.x, c.y], drag.value)) sync();
      drag = { ...drag, x: c.x, y: c.y };
    });
    const end = (): void => {
      // One drag = one undo step: keep only the oldest snapshot pushed since the pointer went down.
      if (drag && ed.undo.length > drag.undoLen + 1) ed.undo.splice(drag.undoLen + 1);
      drag = undefined;
    };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('focus', () => { showCursor = true; fig.redraw(); });
    canvas.addEventListener('blur', () => { showCursor = false; fig.redraw(); });

    ui.onKey((e) => {
      const k = e.key.toLowerCase();
      if (k === 'enter') { submit(); return true; }
      if (/^[1-9]$/.test(k) && Number(k) <= p.palette.length) { pick(Number(k)); return true; }
      if (k === 'e') { pick(0); return true; }
      if (k === 'u') { if (undo(ed)) sync(); return true; }
      if (k === 'y') { if (redo(ed)) sync(); return true; }
      if (document.activeElement !== canvas) return false;
      const d: Record<string, [number, number]> = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
      const m = d[k];
      if (m) {
        cursor = { x: Math.min(p.w - 1, Math.max(0, cursor.x + m[0])), y: Math.min(p.h - 1, Math.max(0, cursor.y + m[1])) };
        status.textContent = `Cursor at column ${cursor.x + 1}, row ${cursor.y + 1}.`;
        fig.redraw();
        return true;
      }
      if (k === ' ') { const v = tool > 0 && ed.cells[cursor.y * p.w + cursor.x] === tool ? 0 : tool; if (setCell(ed, cursor.x, cursor.y, v)) sync(); return true; }
      if (k === 'backspace' || k === 'delete') { if (setCell(ed, cursor.x, cursor.y, 0)) sync(); return true; }
      return false;
    });

    host.append(bar, fig.root, status, checkBtn);
    queueMicrotask(() => canvas.focus({ preventScroll: true }));

    return {
      reveal(chosen, correct) {
        revealed = true;
        report = gradeEdit(q, chosen as number[]);
        canvas.tabIndex = -1;
        for (const b of [...toolBtns, undoBtn, redoBtn, resetBtn, checkBtn]) b.disabled = true;
        fig.redraw();
        status.textContent = correct
          ? '✓ Repaired: the checks pass.'
          : `✗ Not repaired yet. ${[...new Set(report.messages)].slice(0, 2).join(" ")} Circles mark the problem pixels.`;
      },
    };
  },
};
