import type { QuestionUi } from '../core/registry';
import { drawToCanvas, type PixelBuffer } from '../render/buffer';
import { el } from './dom';

/**
 * A pixel image on a canvas, always at an integer scale and never smoothed.
 * Large mode picks the biggest integer scale that fits `maxPx`; 1x mode draws it at native size.
 * In large mode a 1x preview sits beside it, because judging at game scale is the core skill.
 */
export function pixelFigure(buf: PixelBuffer, ui: QuestionUi, maxPx = 256): HTMLElement {
  const main = el('canvas', { class: 'px-main', role: 'img', 'aria-label': 'Pixel art image' });
  const small = el('canvas', { class: 'px-preview', role: 'img', 'aria-label': '1x preview' });
  const caption = el('span', { class: 'px-caption' }, '1×');
  const preview = el('div', { class: 'px-preview-wrap' }, small, caption);
  const fig = el('div', { class: 'px-figure' }, main, preview);
  const draw = (): void => {
    const large = ui.zoomLarge();
    drawToCanvas(main, buf, large ? Math.max(1, Math.floor(maxPx / buf.width)) : 1);
    drawToCanvas(small, buf, 1);
    preview.hidden = !large;
  };
  draw();
  ui.onZoom(draw);
  return fig;
}
