import type { QuestionTypeDef } from '../core/registry';
import { el } from '../ui/dom';
import { digitIndex, sameAnswer } from './shared';

/**
 * `pair-match`: link each left term to its right text. Payload `{ left: {id,text}[], right: {id,text}[] }`;
 * answer = right ids in the order of the left column. Choose a left term (click or key 1-6), then its match
 * (click or key a-f). Choose a linked term again to unlink it. Enter submits once everything is linked.
 */
export interface PairPayload { left: { id: string; text: string }[]; right: { id: string; text: string }[] }

/** Left ids whose chosen partner is wrong; they key `explain.perOption`. */
export const wrongPairs = (leftIds: string[], answer: string[], chosen: string[]): string[] => leftIds.filter((_, i) => chosen[i] !== answer[i]);

export const pairMatch: QuestionTypeDef = {
  id: 'pair-match',
  check: sameAnswer,
  choiceKeys: (q, chosen) => wrongPairs((q.payload as PairPayload).left.map((l) => l.id), q.answer as string[], chosen as string[]),
  mount(host, q, ui) {
    const p = q.payload as PairPayload;
    const link: (string | undefined)[] = p.left.map(() => undefined); // right id per left index
    let active = 0;
    const leftBtns = p.left.map((l, i) => el('button', { type: 'button', class: 'choice-btn', onclick: () => select(i) },
      el('span', { class: 'pick-key' }, String(i + 1)), el('span', { class: 'choice-label' }, l.text), el('span', { class: 'mark' }, '')));
    const rightBtns = p.right.map((r, j) => el('button', { type: 'button', class: 'choice-btn', onclick: () => assign(j) },
      el('span', { class: 'pick-key' }, String.fromCharCode(97 + j)), el('span', { class: 'choice-label' }, r.text), el('span', { class: 'mark' }, '')));
    const submitBtn = el('button', { type: 'button', class: 'next-btn', onclick: () => submit() }, 'Submit matches (Enter)');

    function submit(): void { if (link.every((x) => x !== undefined)) ui.submit([...link]); }
    function select(i: number): void { // choosing a linked term unlinks it
      link[i] = undefined; active = i; paint();
    }
    function assign(j: number): void {
      const id = p.right[j]!.id;
      const used = link.indexOf(id);
      if (used >= 0) link[used] = undefined; // a right text has one partner
      link[active] = id;
      const next = link.findIndex((x) => x === undefined);
      if (next >= 0) active = next;
      paint();
    }
    function paint(): void {
      leftBtns.forEach((b, i) => {
        const r = link[i] === undefined ? -1 : p.right.findIndex((x) => x.id === link[i]);
        b.classList.toggle('picked', i === active && link[i] === undefined);
        b.querySelector('.mark')!.textContent = r >= 0 ? `→ ${String.fromCharCode(97 + r)}` : (i === active ? '← choose its match' : '');
      });
      rightBtns.forEach((b, j) => {
        const i = link.indexOf(p.right[j]!.id);
        b.classList.toggle('picked', i >= 0);
        b.querySelector('.mark')!.textContent = i >= 0 ? `← ${i + 1}` : '';
      });
      submitBtn.disabled = link.some((x) => x === undefined);
    }

    host.append(
      el('p', { class: 'note' }, 'Choose a term (1-' + p.left.length + '), then its match (a-' + String.fromCharCode(96 + p.right.length) + '). Choose a linked term to unlink it.'),
      el('div', { class: 'pair-cols' },
        el('div', { class: 'choice-list', role: 'group', 'aria-label': 'Terms' }, ...leftBtns),
        el('div', { class: 'choice-list', role: 'group', 'aria-label': 'Matches' }, ...rightBtns)),
      submitBtn);
    paint();

    ui.onKey((e) => {
      if (e.key === 'Enter') { submit(); return true; }
      const i = digitIndex(e);
      if (i >= 0 && i < p.left.length) { select(i); return true; }
      const j = e.key.length === 1 ? e.key.toLowerCase().charCodeAt(0) - 97 : -1;
      if (j >= 0 && j < p.right.length) { assign(j); return true; }
      return false;
    });

    return {
      reveal(chosen) {
        const got = chosen as string[], right = q.answer as string[];
        leftBtns.forEach((b, i) => {
          const ok = got[i] === right[i], want = p.right.findIndex((x) => x.id === right[i]);
          b.classList.add(ok ? 'right' : 'wrong');
          b.querySelector('.mark')!.textContent = ok ? `✓ ${String.fromCharCode(97 + want)}` : `✗ should be ${String.fromCharCode(97 + want)}`;
          b.disabled = true;
        });
        rightBtns.forEach((b) => { b.disabled = true; });
        submitBtn.disabled = true;
      },
    };
  },
};
