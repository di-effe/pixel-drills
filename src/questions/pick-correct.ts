import type { QuestionTypeDef } from '../core/registry';
import type { LightPickPayload } from '../generators/light-pick-correct';
import { renderImage, type ImageRef } from '../render/image-ref';
import { el } from '../ui/dom';
import { pixelFigure } from '../ui/figure';
import { digitIndex, sameAnswer } from './shared';

/** `pick-correct`: 2-6 images, pick the right one. Payload: `{ options: { id, image: ImageRef }[], reference? }` (`reference` is a picture shown above the options). Keys 1-9. */
export const pickCorrect: QuestionTypeDef = {
  id: 'pick-correct',
  check: sameAnswer,
  mount(host, q, ui) {
    const p = q.payload as Pick<LightPickPayload, 'options'> & { reference?: ImageRef };
    const buttons = p.options.map((o, i) =>
      el('button', { type: 'button', class: 'pick-btn', 'data-id': o.id, 'aria-label': `Option ${i + 1}`, onclick: () => ui.submit(o.id) },
        el('span', { class: 'pick-key' }, String(i + 1)),
        pixelFigure(renderImage(o.image), ui, 144),
        el('span', { class: 'mark' }, '')));
    if (p.reference) host.append(el('div', { class: 'item-figure' }, pixelFigure(renderImage(p.reference), ui, 144)));
    host.append(el('div', { class: 'pick-grid', role: 'group', 'aria-label': 'Options' }, ...buttons));
    ui.onKey((e) => {
      const i = digitIndex(e);
      if (i < 0 || i >= p.options.length) return false;
      ui.submit(p.options[i]!.id);
      return true;
    });
    return {
      reveal(chosen) {
        buttons.forEach((b, i) => {
          const id = p.options[i]!.id, mark = b.querySelector('.mark')!;
          if (id === q.answer) { b.classList.add('right'); mark.textContent = '✓ correct'; }
          else if (id === chosen) { b.classList.add('wrong'); mark.textContent = '✗ your pick'; }
          b.disabled = true;
        });
      },
    };
  },
};
