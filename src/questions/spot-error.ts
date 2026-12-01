import type { QuestionTypeDef } from '../core/registry';
import type { SpotErrorPayload } from '../generators/shading-spot-error';
import { renderImage } from '../render/image-ref';
import { el } from '../ui/dom';
import { pixelFigure } from '../ui/figure';
import { digitIndex, sameAnswer } from './shared';

/** `spot-error`: one image; name its mistake or choose "none". Payload: `{ image, options: { id, label }[] }`. Keys 1-9. */
export const spotError: QuestionTypeDef = {
  id: 'spot-error',
  check: sameAnswer,
  mount(host, q, ui) {
    const p = q.payload as SpotErrorPayload;
    const buttons = p.options.map((o, i) =>
      el('button', { type: 'button', class: 'choice-btn', 'data-id': o.id, onclick: () => ui.submit(o.id) },
        el('span', { class: 'pick-key' }, String(i + 1)), el('span', { class: 'choice-label' }, o.label), el('span', { class: 'mark' }, '')));
    host.append(el('div', { class: 'spot-error' }, pixelFigure(renderImage(p.image), ui),
      el('div', { class: 'choice-list', role: 'group', 'aria-label': 'What is wrong?' }, ...buttons)));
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
