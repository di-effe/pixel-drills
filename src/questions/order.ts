import type { QuestionTypeDef } from '../core/registry';
import { renderImage, type ImageRef } from '../render/image-ref';
import { el } from '../ui/dom';
import { pixelFigure } from '../ui/figure';
import { digitIndex, sameAnswer } from './shared';

/**
 * `order`: put N images in sequence (for example darkest to lightest). Tap/click to sequence, so it works with a
 * keyboard and on touch screens (no drag needed): choosing an item appends it to "Your order"; choosing a placed item
 * takes it back. Payload: `{ items: { id, image: ImageRef }[], first, last }` (`first`/`last` label the two ends).
 * Answer: the item ids in the right order. Keys 1-9 choose a pool item, Backspace removes the last, Enter submits.
 */
export interface OrderPayload { items: { id: string; image: ImageRef }[]; first: string; last: string }

/** The ids a learner placed in the wrong position; they key `explain.perOption`. */
export const misplaced = (answer: string[], chosen: string[]): string[] => chosen.filter((id, i) => answer[i] !== id);

export const order: QuestionTypeDef = {
  id: 'order',
  check: sameAnswer,
  choiceKeys: (q, chosen) => misplaced(q.answer as string[], (chosen as string[]) ?? []),
  mount(host, q, ui) {
    const p = q.payload as OrderPayload;
    const placed: string[] = [];
    const byId = new Map(p.items.map((it) => [it.id, it]));
    const poolBtns = p.items.map((it, i) =>
      el('button', { type: 'button', class: 'pick-btn', 'data-id': it.id, 'aria-label': `Item ${i + 1}`, onclick: () => toggle(it.id) },
        el('span', { class: 'pick-key' }, String(i + 1)),
        pixelFigure(renderImage(it.image), ui, 96),
        el('span', { class: 'mark' }, '')));
    const row = el('ol', { class: 'order-row', 'aria-label': 'Your order' });
    const submitBtn = el('button', { type: 'button', class: 'next-btn', onclick: () => submit() }, 'Submit order (Enter)');
    submitBtn.disabled = true;

    function submit(): void { if (placed.length === p.items.length) ui.submit([...placed]); }
    function toggle(id: string): void {
      const at = placed.indexOf(id);
      if (at >= 0) placed.splice(at, 1); else placed.push(id);
      paint();
    }
    function paint(): void {
      poolBtns.forEach((b, i) => {
        const at = placed.indexOf(p.items[i]!.id);
        b.classList.toggle('picked', at >= 0);
        b.setAttribute('aria-pressed', String(at >= 0));
        b.querySelector('.mark')!.textContent = at >= 0 ? `placed #${at + 1}` : '';
      });
      row.replaceChildren(...p.items.map((_, i) => {
        const id = placed[i];
        return el('li', { class: 'order-slot' },
          id ? pixelFigure(renderImage(byId.get(id)!.image), ui, 64) : el('span', { class: 'note' }, 'empty'));
      }));
      submitBtn.disabled = placed.length !== p.items.length;
    }

    host.append(
      el('p', { class: 'note' }, `Choose the items one by one, from ${p.first} to ${p.last}. Choose a placed item again to take it back.`),
      el('div', { class: 'pick-grid', role: 'group', 'aria-label': 'Items' }, ...poolBtns),
      el('p', { class: 'note' }, `Your order: ${p.first} → ${p.last}`),
      row, submitBtn);
    paint();

    ui.onKey((e) => {
      if (e.key === 'Enter') { submit(); return true; }
      if (e.key === 'Backspace') { placed.pop(); paint(); return true; }
      const i = digitIndex(e);
      if (i < 0 || i >= p.items.length) return false;
      toggle(p.items[i]!.id);
      return true;
    });

    return {
      reveal(chosen) {
        const right = q.answer as string[], got = chosen as string[];
        row.replaceChildren(...right.map((id, i) =>
          el('li', { class: `order-slot ${got[i] === id ? 'right' : 'wrong'}` },
            pixelFigure(renderImage(byId.get(id)!.image), ui, 64),
            el('span', { class: 'mark' }, got[i] === id ? '✓ right place' : `✗ was item ${p.items.findIndex((it) => it.id === got[i]) + 1}`))));
        host.append(el('p', { class: 'note' }, `Correct order, ${p.first} → ${p.last}, shown above.`));
        poolBtns.forEach((b) => { b.disabled = true; });
        submitBtn.disabled = true;
      },
    };
  },
};
