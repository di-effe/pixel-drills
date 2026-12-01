import type { QuestionTypeDef } from '../core/registry';
import { renderImage, type ImageRef } from '../render/image-ref';
import { el } from '../ui/dom';
import { pixelFigure } from '../ui/figure';

/**
 * `slider-estimate`: estimate a number (a luminance %, an angle...) with a slider. Payload:
 * `{ min, max, step, unit, tolerance, start, image? }`. Answer: the true value. Right = within `tolerance`.
 * Arrow keys move the slider (native range input), Enter submits.
 */
export interface SliderPayload { min: number; max: number; step: number; unit: string; tolerance: number; start: number; image?: ImageRef }

export const withinTolerance = (answer: number, tolerance: number, chosen: unknown): boolean =>
  typeof chosen === 'number' && Number.isFinite(chosen) && Math.abs(chosen - answer) <= tolerance;

export const sliderEstimate: QuestionTypeDef = {
  id: 'slider-estimate',
  check: (q, chosen) => withinTolerance(q.answer as number, (q.payload as SliderPayload).tolerance, chosen),
  choiceKeys: (q, chosen) => [(chosen as number) < (q.answer as number) ? 'low' : 'high'],
  mount(host, q, ui) {
    const p = q.payload as SliderPayload;
    const readout = el('output', { class: 'slider-readout', 'aria-live': 'polite' }, `${p.start}${p.unit}`);
    const input = el('input', {
      type: 'range', class: 'slider-input', min: String(p.min), max: String(p.max), step: String(p.step),
      value: String(p.start), 'aria-label': `Estimate in ${p.unit}`,
    }) as HTMLInputElement;
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }); // the runner ignores keys typed in inputs
    input.addEventListener('input', () => { readout.textContent = `${input.value}${p.unit}`; });
    const submit = (): void => ui.submit(Number(input.value));
    const submitBtn = el('button', { type: 'button', class: 'next-btn', onclick: submit }, 'Submit estimate (Enter)');
    if (p.image) host.append(el('div', { class: 'item-figure' }, pixelFigure(renderImage(p.image), ui, 144)));
    host.append(
      el('p', { class: 'note' }, `Move the slider (arrow keys work), then submit. Within ±${p.tolerance}${p.unit} counts as right.`),
      el('div', { class: 'slider-row' }, el('span', {}, `${p.min}${p.unit}`), input, el('span', {}, `${p.max}${p.unit}`), readout),
      submitBtn);
    queueMicrotask(() => input.focus()); // arrow keys work at once; the host must be in the DOM first
    ui.onKey((e) => { if (e.key === 'Enter') { submit(); return true; } return false; });
    return {
      reveal(chosen) {
        input.disabled = true; submitBtn.disabled = true;
        host.append(el('p', { class: 'note' }, `You said ${chosen}${p.unit}. The true value is ${q.answer}${p.unit}.`));
      },
    };
  },
};
