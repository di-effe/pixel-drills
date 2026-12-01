import { Registry } from '../core/registry';
import type { DemoParams } from '../core/markdown';
import { drawToCanvas } from '../render/buffer';
import { hsvToRgb } from '../render/colour';
import { FORMS, type FormId } from '../render/forms';
import { buildRamp } from '../render/ramp';
import { LIGHT_DIRS, LIGHT_NAMES, SIZE, shade } from '../render/shading';
import { el } from './dom';
import { zoom } from './zoom-state';

/** A lesson widget: fills `host` from the block's params and returns a cleanup. Lessons refer to widgets by id only. */
export type Demo = (host: HTMLElement, params: DemoParams) => () => void;
export const demos = new Registry<Demo>('demos');

/**
 * `light-stage`: a shaded form and a lamp you drag around it. The pixels are re-rendered with `shade()`
 * for the nearest of the 8 `LIGHT_DIRS`, so the bands visibly move with the light.
 * params: shape (sphere|cube|cylinder|cone|torus), dir (start index 0..7), hue (0..359).
 */
const lightStage: Demo = (host, params) => {
  const shape = (typeof params.shape === 'string' && params.shape in FORMS ? params.shape : 'sphere') as FormId;
  const hue = typeof params.hue === 'number' ? params.hue : 28;
  const ramp = buildRamp({ base: hsvToRgb([hue, 0.6, 0.7]), steps: 6, hueShift: 15, valueRange: [0.14, 1] });
  const form = FORMS[shape]();
  let dir = typeof params.dir === 'number' ? ((params.dir % 8) + 8) % 8 : 7;

  const canvas = el('canvas', { class: 'px-main demo-canvas', role: 'img', tabindex: 0, 'aria-label': 'Shaded form. Drag, or use the arrow keys, to move the lamp.' });
  const small = el('canvas', { class: 'px-preview', role: 'img', 'aria-label': '1x preview' });
  const preview = el('div', { class: 'px-preview-wrap' }, small, el('span', {}, '1×'));
  const label = el('p', { class: 'note', 'aria-live': 'polite' });
  const buttons = LIGHT_NAMES.map((name, i) => el('button', { type: 'button', 'aria-label': `Lamp ${name}`, onclick: () => set(i) }, ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][i]));

  const draw = (): void => {
    const img = shade({ form, ramp, dir }).image;
    const large = zoom.large;
    drawToCanvas(canvas, img, large ? Math.max(1, Math.floor(256 / SIZE)) : 1);
    drawToCanvas(small, img, 1);
    preview.hidden = !large;
    label.textContent = `Lamp: ${LIGHT_NAMES[dir]}. The highlight sits on the lamp side; the core shadow and the cast shadow are on the far side.`;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === dir)));
  };
  function set(d: number): void { dir = ((d % 8) + 8) % 8; draw(); }

  // Dragging: the lamp goes to the 45° sector (of 8) the pointer is in, measured from the canvas centre.
  const fromPointer = (e: PointerEvent): void => {
    const r = canvas.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = (r.top + r.height / 2) - e.clientY;
    if (Math.hypot(dx, dy) < 4) return;
    const best = LIGHT_DIRS.reduce((bi, [lx, ly], i) => (lx * dx + ly * dy > LIGHT_DIRS[bi]![0] * dx + LIGHT_DIRS[bi]![1] * dy ? i : bi), 0);
    if (best !== dir) set(best);
  };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); fromPointer(e); });
  canvas.addEventListener('pointermove', (e) => { if (canvas.hasPointerCapture(e.pointerId)) fromPointer(e); });
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { set(dir + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { set(dir - 1); e.preventDefault(); }
  });

  host.append(el('div', { class: 'demo light-stage' },
    el('div', { class: 'px-figure' }, canvas, preview),
    el('div', { class: 'controls', role: 'group', 'aria-label': 'Lamp position' }, ...buttons),
    label));
  draw();
  const off = zoom.subscribe(draw);
  return off;
};
demos.register('light-stage', lightStage);
