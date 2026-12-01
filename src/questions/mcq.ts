import type { QuestionTypeDef } from '../core/registry';
import { renderImage, type ImageRef } from '../render/image-ref';
import { el } from '../ui/dom';
import { pixelFigure } from '../ui/figure';
import { digitIndex, sameAnswer } from './shared';

/**
 * `mcq`: pick one option, or several when the answer is an array ("select all that apply", then Submit).
 * Payload: `{ options: { id, text }[], multi, figure? }`; `figure` is a reference image drawn above the options. Keys 1-9 choose or toggle; Enter submits a multi-select.
 */
interface McqPayload { options: { id: string; text: string }[]; multi: boolean; figure?: ImageRef }

export const mcq: QuestionTypeDef = {
  id: 'mcq',
  check: sameAnswer,
  mount(host, q, ui) {
    const p = q.payload as McqPayload;
    const picked = new Set<string>();
    const buttons = p.options.map((o, i) =>
      el('button', {
        type: 'button', class: 'choice-btn', 'data-id': o.id,
        ...(p.multi ? { role: 'checkbox', 'aria-checked': 'false' } : {}),
        onclick: () => choose(o.id),
      }, el('span', { class: 'pick-key' }, String(i + 1)), el('span', { class: 'choice-label' }, o.text), el('span', { class: 'mark' }, '')));

    const submit = (): void => { if (picked.size) ui.submit([...picked].sort()); };
    const submitBtn = p.multi ? el('button', { type: 'button', class: 'next-btn', onclick: submit }, 'Submit answer (Enter)') : null;

    function choose(id: string): void {
      if (!p.multi) { ui.submit(id); return; }
      if (picked.has(id)) picked.delete(id); else picked.add(id);
      buttons.forEach((b, i) => {
        const on = picked.has(p.options[i]!.id);
        b.setAttribute('aria-checked', String(on));
        b.classList.toggle('picked', on);
        b.querySelector('.mark')!.textContent = on ? '☑' : '';
      });
    }

    if (p.figure) {
      const img = renderImage(p.figure);
      host.append(el('div', { class: 'item-figure' }, pixelFigure(img, ui, Math.min(280, img.width * 24)))); // small figures are not blown up past 24x
    }
    if (p.multi) host.append(el('p', { class: 'note' }, 'Select all that apply.'));
    host.append(el('div', { class: 'choice-list', role: p.multi ? 'group' : 'radiogroup', 'aria-label': 'Options' }, ...buttons));
    if (submitBtn) host.append(submitBtn);

    ui.onKey((e) => {
      if (p.multi && e.key === 'Enter') { submit(); return true; }
      const i = digitIndex(e);
      if (i < 0 || i >= p.options.length) return false;
      choose(p.options[i]!.id);
      return true;
    });

    const correctIds = new Set((Array.isArray(q.answer) ? q.answer : [q.answer]).map(String));
    return {
      reveal(chosen) {
        const chosenIds = new Set((Array.isArray(chosen) ? chosen : [chosen]).map(String));
        buttons.forEach((b, i) => {
          const id = p.options[i]!.id, mark = b.querySelector('.mark')!;
          const isRight = correctIds.has(id), wasPicked = chosenIds.has(id);
          if (isRight) { b.classList.add('right'); mark.textContent = wasPicked ? '✓ correct, you picked it' : '✓ correct answer'; }
          else if (wasPicked) { b.classList.add('wrong'); mark.textContent = '✗ your pick'; }
          b.disabled = true;
        });
        if (submitBtn) submitBtn.disabled = true;
      },
    };
  },
};
