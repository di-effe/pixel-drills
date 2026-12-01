import { generators } from '../core/registry';
import { bundledModules } from '../core/content-bundle';
import { allSources } from '../session/sources';
import { expandItem } from '../core/items';
import { createRng } from '../core/rng';
import type { QuestionInstance } from '../core/types';
import type { Difficulty } from '../core/types';
import { el } from './dom';
import { runQuestion } from './question-runner';

/** Practice mode: free drill on any generator at a chosen difficulty. Affects no scheduling or progress. */
export function mountPractice(host: HTMLElement): () => void {
  let ctl = new AbortController();
  let tally = { right: 0, total: 0 };

  const modules = bundledModules().filter((m) => m.items.length > 0);
  // Topic = everything that trains the module's skills, mixed (generators and authored items together).
  const topics = bundledModules().filter((m) => allSources().some((s) => s.skills.some((k) => m.def.skills.some((ms) => ms.id === k))));
  const genSel = el('select', { id: 'gen', 'aria-label': 'Question source' },
    ...topics.map((m) => el('option', { value: `topic:${m.def.id}` }, `Topic: ${m.def.title} (mixed)`)),
    ...generators.ids().map((id) => el('option', { value: `gen:${id}` }, `Generator: ${id}`)),
    ...modules.map((m) => el('option', { value: `items:${m.def.id}` }, `Authored: ${m.def.title} (${m.items.length})`)));

  /** One question from the chosen source. Authored items near the chosen level come first; else any item. */
  function makeQuestion(seed: number, difficulty: Difficulty): QuestionInstance {
    const rng = createRng(seed);
    const [kind, id] = genSel.value.split(':') as ['gen' | 'items' | 'topic', string];
    if (kind === 'topic') {
      const ids = new Set(modules.concat(topics).find((m) => m.def.id === id)!.def.skills.map((k) => k.id));
      const pool = allSources().filter((src) => src.skills.some((k) => ids.has(k)));
      const src = rng.pick(pool);
      return src.make(seed, (src.difficulty ?? difficulty) as Difficulty);
    }
    if (kind === 'gen') return generators.get(id)(rng, { seed, difficulty }, { source: 'practice' });
    const all = modules.find((m) => m.def.id === id)!.items;
    const near = all.filter((i) => Math.abs(i.item.difficulty - difficulty) <= 1);
    const { item, file } = rng.pick(near.length ? near : all);
    return expandItem(item, rng, { source: 'practice', seed, file });
  }
  const diffSel = el('select', { id: 'diff', 'aria-label': 'Difficulty' },
    ...[1, 2, 3, 4, 5].map((d) => el('option', { value: d, selected: d === 3 }, `Difficulty ${d}`)));
  const wanted = new URLSearchParams(location.hash.split('?')[1] ?? '').get('topic');
  if (wanted && topics.some((m) => m.def.id === wanted)) genSel.value = `topic:${wanted}`;
  const score = el('span', { class: 'score' }, '');
  const stage = el('div', { class: 'stage' });
  const start = el('button', { type: 'button', class: 'next-btn', onclick: () => { ctl.abort(); ctl = new AbortController(); tally = { right: 0, total: 0 }; score.textContent = ''; void loop(ctl); } }, 'Start drill');

  host.replaceChildren(
    el('h2', {}, 'Practice'),
    el('p', {}, 'Free drill. Nothing here changes your progress.'),
    el('div', { class: 'controls' },
      el('label', { for: 'gen' }, 'Source '), genSel, ' ',
      el('label', { for: 'diff' }, 'Level '), diffSel, ' ', start, ' ', score),
    stage);

  async function loop(mine: AbortController): Promise<void> {
    while (!mine.signal.aborted) {
      const seed = Math.floor(Math.random() * 2 ** 31);
      const difficulty = Number(diffSel.value) as Difficulty;
      const q = makeQuestion(seed, difficulty);
      const out = await runQuestion(stage, q, { progressLabel: `Question ${tally.total + 1}`, signal: mine.signal });
      if (mine.signal.aborted) return;
      tally.total++;
      if (out.correct) tally.right++;
      score.textContent = `Score: ${tally.right}/${tally.total}`;
    }
  }

  return () => ctl.abort();
}
