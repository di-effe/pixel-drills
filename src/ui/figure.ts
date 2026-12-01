import type { QuestionUi } from '../core/registry';
import { drawToCanvas, type PixelBuffer } from '../render/buffer';
import { el } from './dom';

/**
 * A pixel image on a canvas, always at an integer scale and never smoothed.
 * Large mode picks the biggest integer scale that fits `maxPx`; 1x mode draws it at native size.
 * In large mode a 1x preview sits beside it, because judging at game scale is the core skill.
 */
export interface Figure {
  root: HTMLElement;
  /** The big canvas (click target). */
  canvas: HTMLCanvasElement;
  /** Current integer scale of `canvas`. */
  scale(): number;
  redraw(): void;
}

export const pixelFigure = (buf: PixelBuffer, ui: QuestionUi, maxPx = 256): HTMLElement => pixelFigureEx(buf, ui, maxPx).root;

/** Like `pixelFigure`, but also hands back the canvas and takes an `overlay` painted over it after every redraw (markers, grid). */
export function pixelFigureEx(
  buf: PixelBuffer, ui: QuestionUi, maxPx = 256,
  overlay?: (ctx: CanvasRenderingContext2D, scale: number) => void,
): Figure {
  const main = el('canvas', { class: 'px-main', role: 'img', 'aria-label': 'Pixel art image' });
  const small = el('canvas', { class: 'px-preview', role: 'img', 'aria-label': '1x preview' });
  const caption = el('span', { class: 'px-caption' }, '1×');
  const preview = el('div', { class: 'px-preview-wrap' }, small, caption);
  const fig = el('div', { class: 'px-figure' }, main, preview);
  let scale = 1;
  const draw = (): void => {
    const large = ui.zoomLarge();
    scale = large ? Math.max(1, Math.floor(maxPx / buf.width)) : 1;
    drawToCanvas(main, buf, scale);
    overlay?.(main.getContext('2d')!, scale);
    drawToCanvas(small, buf, 1);
    preview.hidden = !large;
  };
  draw();
  ui.onZoom(draw);
  return { root: fig, canvas: main, scale: () => scale, redraw: draw };
}
