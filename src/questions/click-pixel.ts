import type { QuestionTypeDef } from '../core/registry';
import { renderImage, type ImageRef } from '../render/image-ref';
import { el } from '../ui/dom';
import { pixelFigureEx } from '../ui/figure';

/**
 * `click-pixel`: click the offending pixel(s) on a zoomed grid. Mouse, or keyboard: focus the grid,
 * arrow keys move the cursor, Space/Enter picks the pixel under it.
 *
 * answer  = { regions, tolerance }: each region is a set of acceptable pixels (a single offending pixel is a
 *           1-pixel region; "the core shadow" is every pixel of that tone). One click must land within
 *           `tolerance` pixels (Chebyshev distance) of each region, with exactly one click per region.
 * payload = { image, labels? }: `labels` names what every pixel is, so a wrong click can be explained
 *           (feedback looks up `explain.perOption[<label of clicked pixel>]`).
 * One region: a click submits at once. Several: clicks toggle and Submit confirms.
 */
export interface Pixel { x: number; y: number }
export interface ClickPixelAnswer { regions: Pixel[][]; tolerance: number }
export interface ClickPixelPayload {
  image: ImageRef;
  labels?: { w: number; keys: string[]; cells: number[] };
}

/** Pure check. Greedy matching is enough for the few, well-separated targets these drills use. */
export function checkClicks(answer: ClickPixelAnswer, clicks: Pixel[]): boolean {
  if (clicks.length !== answer.regions.length) return false;
  const used = new Set<number>();
  for (const region of answer.regions) {
    const hit = clicks.findIndex((c, i) => !used.has(i) && region.some((p) => Math.max(Math.abs(p.x - c.x), Math.abs(p.y - c.y)) <= answer.tolerance));
    if (hit < 0) return false;
    used.add(hit);
  }
  return true;
}

const labelAt = (p: ClickPixelPayload, c: Pixel): string | undefined =>
  p.labels ? p.labels.keys[p.labels.cells[c.y * p.labels.w + c.x] ?? -1] : undefined;

export const clickPixel: QuestionTypeDef = {
  id: 'click-pixel',
  check: (q, chosen) => Array.isArray(chosen) && checkClicks(q.answer as ClickPixelAnswer, chosen as Pixel[]),
  choiceKeys(q, chosen) {
    const p = q.payload as ClickPixelPayload;
    return (chosen as Pixel[]).flatMap((c) => labelAt(p, c) ?? []);
  },
  mount(host, q, ui) {
    const p = q.payload as ClickPixelPayload;
    const ans = q.answer as ClickPixelAnswer;
    const buf = renderImage(p.image);
    const single = ans.regions.length === 1;
    let clicks: Pixel[] = [];
    let cursor: Pixel = { x: Math.floor(buf.width / 2), y: Math.floor(buf.height / 2) };
    let revealed = false;
    let showCursor = false;

    const fig = pixelFigureEx(buf, ui, Math.min(320, window.innerWidth - 56), (ctx, k) => {
      ctx.lineWidth = Math.max(1, Math.floor(k / 6));
      if (k >= 6 && !revealed) { // faint pixel grid, only when zoomed enough to be useful
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        for (let i = 1; i < buf.width; i++) { ctx.moveTo(i * k + 0.5, 0); ctx.lineTo(i * k + 0.5, buf.height * k); }
        for (let j = 1; j < buf.height; j++) { ctx.moveTo(0, j * k + 0.5); ctx.lineTo(buf.width * k, j * k + 0.5); }
        ctx.stroke();
      }
      if (revealed) { // the correct area, outlined in green
        ctx.strokeStyle = '#1fd16a';
        for (const r of ans.regions) for (const px of r) ctx.strokeRect(px.x * k + 1, px.y * k + 1, k - 2, k - 2);
      }
      for (const c of clicks) { // your clicks: white square, or a red cross once revealed
        if (revealed) {
          ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = Math.max(2, Math.floor(k / 4));
          ctx.beginPath();
          ctx.moveTo(c.x * k, c.y * k); ctx.lineTo((c.x + 1) * k, (c.y + 1) * k);
          ctx.moveTo((c.x + 1) * k, c.y * k); ctx.lineTo(c.x * k, (c.y + 1) * k);
          ctx.stroke();
        } else { ctx.strokeStyle = '#fff'; ctx.strokeRect(c.x * k + 0.5, c.y * k + 0.5, Math.max(1, k - 1), Math.max(1, k - 1)); }
      }
      if (showCursor && !revealed) { ctx.strokeStyle = '#ffd400'; ctx.lineWidth = Math.max(2, Math.floor(k / 4)); ctx.strokeRect(cursor.x * k, cursor.y * k, k, k); }
    });
    const canvas = fig.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Pixel grid. Arrow keys move the cursor, Space or Enter picks the pixel.');
    canvas.classList.add('clickable');

    const status = el('p', { class: 'note', 'aria-live': 'polite' }, single ? 'Click the pixel area asked for.' : `Click ${ans.regions.length} places, then Submit.`);
    const submitBtn = single ? null : el('button', { type: 'button', class: 'next-btn', onclick: () => confirm() }, 'Submit (Enter)');

    function pick(c: Pixel): void {
      if (revealed) return;
      if (single) { clicks = [c]; fig.redraw(); ui.submit(clicks); return; }
      const at = clicks.findIndex((o) => o.x === c.x && o.y === c.y);
      if (at >= 0) clicks.splice(at, 1); else clicks.push(c);
      status.textContent = `${clicks.length} of ${ans.regions.length} picked.`;
      fig.redraw();
    }
    function confirm(): void { if (clicks.length === ans.regions.length) ui.submit(clicks); }

    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * buf.width), y = Math.floor(((e.clientY - r.top) / r.height) * buf.height);
      if (x >= 0 && y >= 0 && x < buf.width && y < buf.height) { cursor = { x, y }; pick({ x, y }); }
    });
    canvas.addEventListener('focus', () => { showCursor = true; fig.redraw(); });
    canvas.addEventListener('blur', () => { showCursor = false; fig.redraw(); });

    ui.onKey((e) => {
      if (document.activeElement !== canvas) {
        if (e.key === 'Enter' && submitBtn) { confirm(); return true; }
        return false;
      }
      const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const m = d[e.key];
      if (m) {
        cursor = { x: Math.min(buf.width - 1, Math.max(0, cursor.x + m[0])), y: Math.min(buf.height - 1, Math.max(0, cursor.y + m[1])) };
        status.textContent = `Cursor at column ${cursor.x + 1}, row ${cursor.y + 1}.`;
        fig.redraw();
        return true;
      }
      if (e.key === ' ' || e.key === 'Enter') { if (e.key === 'Enter' && !single && clicks.length === ans.regions.length) { confirm(); return true; } pick(cursor); return true; }
      return false;
    });

    host.append(fig.root, status);
    if (submitBtn) host.append(submitBtn);
    queueMicrotask(() => canvas.focus({ preventScroll: true }));

    return {
      reveal(_chosen, correct) {
        revealed = true;
        canvas.tabIndex = -1;
        fig.redraw();
        status.textContent = correct
          ? '✓ Correct: your click is inside the green outline.'
          : '✗ Green outline = the correct area. Red ✗ = where you clicked.';
        if (submitBtn) submitBtn.disabled = true;
      },
    };
  },
};
