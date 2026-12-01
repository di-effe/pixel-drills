import type { QuestionTypeDef } from '../core/registry';
import type { DirRingPayload } from '../generators/light-direction';
import { renderImage } from '../render/image-ref';
import { LIGHT_NAMES } from '../render/shading';
import { el } from '../ui/dom';
import { pixelFigure } from '../ui/figure';
import { digitIndex, sameAnswer } from './shared';

/** `dir-ring`: click one of 8 lamp positions around the stage. Keys 1-8 run clockwise from the top. */
const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
/** [row, column] of each position in the 3x3 grid; the picture sits in the middle. */
const CELL: readonly (readonly [number, number])[] = [[1, 2], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [2, 1], [1, 1]];

export const dirRing: QuestionTypeDef = {
  id: 'dir-ring',
  check: sameAnswer,
  mount(host, q, ui) {
    const p = q.payload as DirRingPayload;
    const buttons = ARROWS.map((arrow, i) =>
      el('button', {
        type: 'button', class: 'ring-btn', 'data-id': i,
        style: `grid-row:${CELL[i]![0]};grid-column:${CELL[i]![1]}`,
        'aria-label': `${i + 1}: lamp at the ${LIGHT_NAMES[i]}`,
        onclick: () => ui.submit(i),
      }, el('span', { class: 'ring-key' }, String(i + 1)), el('span', { class: 'ring-arrow', 'aria-hidden': 'true' }, arrow)));
    // Largest picture that leaves room for the two side columns (page + card padding, buttons, gaps).
    const side = window.innerWidth <= 420 ? 48 : 56;
    const maxPx = Math.max(64, Math.min(256, window.innerWidth - 64 - 2 * side - 12));
    const middle = el('div', { class: 'ring-middle' }, pixelFigure(renderImage(p.image), ui, maxPx));
    host.append(el('div', { class: 'dir-ring', role: 'group', 'aria-label': 'Where is the lamp?' }, ...buttons, middle));
    ui.onKey((e) => {
      const i = digitIndex(e);
      if (i < 0 || i > 7) return false;
      ui.submit(i);
      return true;
    });
    return {
      reveal(chosen) {
        buttons.forEach((b, i) => {
          if (i === q.answer) { b.classList.add('right'); b.append(el('span', { class: 'mark' }, '✓', el('span', { class: 'mark-words' }, ' lamp here'))); }
          else if (i === chosen) { b.classList.add('wrong'); b.append(el('span', { class: 'mark' }, '✗', el('span', { class: 'mark-words' }, ' your pick'))); }
          b.disabled = true;
        });
      },
    };
  },
};
