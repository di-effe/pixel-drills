import { generators } from '../core/registry';
import { createRng } from '../core/rng';
import type { Difficulty } from '../core/types';
import { el } from './dom';
import { runQuestion } from './question-runner';

/** Practice mode: free drill on any generator at a chosen difficulty. Affects no scheduling or progress. */
export function mountPractice(host: HTMLElement): () => void {
  let ctl = new AbortController();
  let tally = { right: 0, total: 0 };

  const genSel = el('select', { id: 'gen', 'aria-label': 'Generator' },
    ...generators.ids().map((id) => el('option', { value: id }, id)));
  const diffSel = el('select', { id: 'diff', 'aria-label': 'Difficulty' },
    ...[1, 2, 3, 4, 5].map((d) => el('option', { value: d, selected: d === 3 }, `Difficulty ${d}`)));
  const score = el('span', { class: 'score' }, '');
  const stage = el('div', { class: 'stage' });
  const start = el('button', { type: 'button', class: 'next-btn', onclick: () => { ctl.abort(); ctl = new AbortController(); tally = { right: 0, total: 0 }; score.textContent = ''; void loop(ctl); } }, 'Start drill');

  host.replaceChildren(
    el('h2', {}, 'Practice'),
    el('p', {}, 'Free drill. Nothing here changes your progress.'),
    el('div', { class: 'controls' },
      el('label', { for: 'gen' }, 'Generator '), genSel, ' ',
      el('label', { for: 'diff' }, 'Level '), diffSel, ' ', start, ' ', score),
    stage);

  async function loop(mine: AbortController): Promise<void> {
    while (!mine.signal.aborted) {
      const seed = Math.floor(Math.random() * 2 ** 31);
      const difficulty = Number(diffSel.value) as Difficulty;
      const q = generators.get(genSel.value)(createRng(seed), { seed, difficulty }, { source: 'practice' });
      const out = await runQuestion(stage, q, { progressLabel: `Question ${tally.total + 1}`, signal: mine.signal });
      if (mine.signal.aborted) return;
      tally.total++;
      if (out.correct) tally.right++;
      score.textContent = `Score: ${tally.right}/${tally.total}`;
    }
  }

  return () => ctl.abort();
}
