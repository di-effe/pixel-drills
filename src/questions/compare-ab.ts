import type { QuestionTypeDef } from '../core/registry';
import { renderImage, type ImageRef } from '../render/image-ref';
import { el } from '../ui/dom';
import { pixelFigure } from '../ui/figure';
import { digitIndex } from './shared';

/**
 * `compare-ab`: two versions of the same thing; "which reads better, and why?"
 * payload = { options: [{ id, image }, { id, image }], reasons?: { id, label }[] }
 * answer  = { pick: <option id>, why?: <reason id> }
 * Step 1: pick A or B (keys 1/2). Step 2 (when `reasons` exist): pick the reason (keys 1-9). The answer
 * submitted is `{ pick, why }`; it is right only when both match. Wrong parts are explained through
 * `explain.perOption[<wrong option id or reason id>]`.
 */
export interface CompareAbPayload { options: { id: string; image: ImageRef }[]; reasons?: { id: string; label: string }[] }
export interface CompareAbAnswer { pick: string; why?: string }

export const compareAb: QuestionTypeDef = {
  id: 'compare-ab',
  check(q, chosen) {
    const a = q.answer as CompareAbAnswer, c = chosen as Partial<CompareAbAnswer> | null;
    return !!c && typeof c === 'object' && c.pick === a.pick && c.why === a.why;
  },
  choiceKeys(q, chosen) {
    const a = q.answer as CompareAbAnswer, c = chosen as CompareAbAnswer;
    return [c.pick !== a.pick ? c.pick : undefined, a.why !== undefined && c.why !== a.why ? c.why : undefined].filter((k): k is string => !!k);
  },
  mount(host, q, ui) {
    const p = q.payload as CompareAbPayload;
    const ans = q.answer as CompareAbAnswer;
    let pick: string | undefined;
    const label = (i: number): string => (i === 0 ? 'A' : 'B');
    const status = el('p', { class: 'note', 'aria-live': 'polite' }, 'Pick the version that reads better (1 or 2).');
    const buttons = p.options.map((o, i) =>
      el('button', { type: 'button', class: 'pick-btn', 'data-id': o.id, 'aria-label': `Version ${label(i)}`, onclick: () => choose(o.id) },
        el('span', { class: 'pick-key' }, String(i + 1)), el('span', { class: 'choice-label' }, `Version ${label(i)}`),
        pixelFigure(renderImage(o.image), ui, 144), el('span', { class: 'mark' }, '')));
    const reasonHost = el('div', { class: 'choice-list', role: 'group', 'aria-label': 'Why?', hidden: true });
    const reasonBtns = (p.reasons ?? []).map((r, i) =>
      el('button', { type: 'button', class: 'choice-btn', 'data-id': r.id, onclick: () => why(r.id) },
        el('span', { class: 'pick-key' }, String(i + 1)), el('span', { class: 'choice-label' }, r.label), el('span', { class: 'mark' }, '')));
    reasonHost.append(...reasonBtns);

    function choose(id: string): void {
      if (pick !== undefined) return;
      pick = id;
      buttons.forEach((b) => { b.disabled = true; b.classList.toggle('picked', b.dataset.id === id); });
      if (!reasonBtns.length) { ui.submit({ pick }); return; }
      reasonHost.hidden = false;
      status.textContent = 'Now: why does it read better?';
      reasonBtns[0]!.focus({ preventScroll: true });
    }
    function why(id: string): void { if (pick !== undefined) ui.submit({ pick, why: id }); }

    host.append(el('div', { class: 'pick-grid', role: 'group', 'aria-label': 'Versions' }, ...buttons), status, reasonHost);
    ui.onKey((e) => {
      const i = digitIndex(e);
      if (i < 0) return false;
      if (pick === undefined) { if (i >= p.options.length) return false; choose(p.options[i]!.id); return true; }
      if (i >= reasonBtns.length) return false;
      why(p.reasons![i]!.id);
      return true;
    });
    return {
      reveal(chosen) {
        const c = chosen as CompareAbAnswer;
        buttons.forEach((b, i) => {
          const id = p.options[i]!.id, mark = b.querySelector('.mark')!;
          b.disabled = true;
          if (id === ans.pick) { b.classList.add('right'); mark.textContent = '✓ reads better'; }
          else if (id === c.pick) { b.classList.add('wrong'); mark.textContent = '✗ your pick'; }
        });
        reasonBtns.forEach((b, i) => {
          const id = p.reasons![i]!.id, mark = b.querySelector('.mark')!;
          b.disabled = true;
          if (id === ans.why) { b.classList.add('right'); mark.textContent = '✓ the reason'; }
          else if (id === c.why) { b.classList.add('wrong'); mark.textContent = '✗ your pick'; }
        });
        if (reasonBtns.length) reasonHost.hidden = false;
        status.textContent = '';
      },
    };
  },
};
