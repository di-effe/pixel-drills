import { bundledModules } from '../core/content-bundle';
import { expandItem } from '../core/items';
import { generators } from '../core/registry';
import { createRng } from '../core/rng';
import type { Difficulty, QuestionInstance } from '../core/types';
import { allSources } from '../session/sources';
import { makeDistinct, pickFresh } from '../session/variety';
import { el } from './dom';
import { icon, moduleHue } from './home-art';
import { humanize, levelPool, LEVELS, summaryText } from './practice-model';
import { runQuestion } from './question-runner';

/**
 * Practice mode: a free drill on a topic (or everything) at a chosen level. Affects no scheduling or progress.
 * Tiles and level buttons drive two plain selects (`#gen`, `#diff`) that sit in "Advanced" with the exact drill types.
 * `#/practice?topic=<moduleId>` preselects a topic.
 */
export function mountPractice(host: HTMLElement): () => void {
  let ctl = new AbortController();
  let tally = { right: 0, total: 0 };
  const used = new Map<string, number>(); // how often each source was shown in this drill
  const seen = new Set<string>();         // tasks already shown (see makeDistinct)
  let lastId: string | undefined;

  const modules = bundledModules().filter((m) => m.items.length > 0);
  // Topic = everything that trains the module's skills, mixed (generators and authored items together).
  const topics = bundledModules().filter((m) => allSources().some((s) => s.skills.some((k) => m.def.skills.some((ms) => ms.id === k))));
  const genSel = el('select', { id: 'gen', 'aria-label': 'Question source' },
    el('option', { value: 'all' }, 'Everything (mixed)'),
    ...topics.map((m) => el('option', { value: `topic:${m.def.id}` }, `Topic: ${m.def.title} (mixed)`)),
    ...generators.ids().map((id) => el('option', { value: `gen:${id}` }, `Drill: ${humanize(id)}`)),
    ...modules.map((m) => el('option', { value: `items:${m.def.id}` }, `Authored questions: ${m.def.title} (${m.items.length})`)));
  const diffSel = el('select', { id: 'diff', 'aria-label': 'Difficulty' },
    ...LEVELS.map((l) => el('option', { value: l.n, selected: l.n === 3 }, `Level ${l.n}: ${l.name}`)));

  /** One question from the chosen source. Authored items near the chosen level come first; else any item. */
  function makeQuestion(seed: number, difficulty: Difficulty): QuestionInstance {
    const rng = createRng(seed);
    const [kind, id] = genSel.value.split(':') as ['all' | 'gen' | 'items' | 'topic', string | undefined];
    if (kind === 'all' || kind === 'topic') {
      const ids = new Set(kind === 'topic' ? topics.find((m) => m.def.id === id)!.def.skills.map((k) => k.id) : []);
      const pool = levelPool(allSources().filter((src) => kind === 'all' || src.skills.some((k) => ids.has(k))), difficulty);
      const src = pickFresh(pool, used, lastId, rng); // every source once before any repeats, never the same one back to back
      lastId = src.id;
      return makeDistinct((sd) => src.make(sd, (src.difficulty ?? difficulty) as Difficulty), seed, seen);
    }
    if (kind === 'gen') return makeDistinct((sd) => generators.get(id!)(createRng(sd), { seed: sd, difficulty }, { source: 'practice' }), seed, seen);
    const all = modules.find((m) => m.def.id === id)!.items;
    const near = all.filter((i) => Math.abs(i.item.difficulty - difficulty) <= 1);
    const picked = pickFresh((near.length ? near : all).map((e) => ({ ...e, id: e.item.id, kind: 'item' as const })), used, lastId, rng);
    lastId = picked.id;
    return expandItem(picked.item, rng, { source: 'practice', seed, file: picked.file });
  }

  const wanted = new URLSearchParams(location.hash.split('?')[1] ?? '').get('topic');
  if (wanted && topics.some((m) => m.def.id === wanted)) genSel.value = `topic:${wanted}`;

  // --- tiles and level buttons (views of the two selects)
  const tiles: HTMLButtonElement[] = [];
  const tile = (value: string, label: string, art: Node): HTMLButtonElement => {
    const b = el('button', { type: 'button', class: 'pick-tile', 'data-value': value, onclick: () => { genSel.value = value; refresh(); } }, art, el('span', {}, label)) as HTMLButtonElement;
    tiles.push(b);
    return b;
  };
  const tileBox = el('div', { class: 'pick-tiles', role: 'group', 'aria-label': 'What to practise' },
    tile('all', 'Everything', icon('practise', 2, 8)),
    ...topics.map((m) => tile(`topic:${m.def.id}`, m.def.title, el('span', { class: 'tile-icon', style: `--h:${moduleHue(m.def.id)}` }, icon(m.def.id, 2, moduleHue(m.def.id))))));
  const levelBtns = LEVELS.map((l) => el('button', { type: 'button', class: 'level-btn', title: l.hint, onclick: () => { diffSel.value = String(l.n); refresh(); } },
    el('strong', {}, String(l.n)), el('span', {}, l.name)) as HTMLButtonElement);
  const levelHint = el('p', { class: 'note' });
  const levelBox = el('div', { class: 'levels', role: 'group', 'aria-label': 'Level' }, ...levelBtns);
  const current = el('p', { class: 'practice-now', 'aria-live': 'polite' });
  function refresh(): void {
    for (const t of tiles) t.setAttribute('aria-pressed', String(t.dataset.value === genSel.value));
    const lvl = LEVELS[Number(diffSel.value) - 1]!;
    levelBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === lvl.n)));
    levelHint.textContent = `Level ${lvl.n}, ${lvl.name.toLowerCase()}: ${lvl.hint}`;
    current.textContent = `Practising: ${genSel.selectedOptions[0]?.textContent ?? ''}, level ${lvl.n}.`;
  }
  genSel.addEventListener('change', refresh); diffSel.addEventListener('change', refresh);

  const score = el('span', { class: 'score' }, '');
  const summary = el('p', { class: 'practice-summary', 'aria-live': 'polite' });
  const stage = el('div', { class: 'stage' });
  const stop = el('button', { type: 'button', hidden: true, onclick: () => finish() }, 'Stop and see score') as HTMLButtonElement;
  const start = el('button', { type: 'button', class: 'next-btn', onclick: () => begin() }, 'Start drill') as HTMLButtonElement;

  function begin(): void {
    ctl.abort(); ctl = new AbortController(); tally = { right: 0, total: 0 }; used.clear(); seen.clear(); lastId = undefined;
    score.textContent = ''; summary.textContent = ''; stop.hidden = false; start.textContent = 'Restart drill';
    void loop(ctl);
  }
  function finish(): void {
    ctl.abort(); stage.replaceChildren(); stop.hidden = true; start.textContent = 'Start a new drill';
    summary.textContent = `Drill finished: ${summaryText(tally.right, tally.total)}. Nothing was recorded; use a session for that.`;
  }

  host.replaceChildren(
    el('h2', {}, 'Practice'),
    el('p', {}, 'Free drills on any topic. Nothing here is recorded, so it is the safe place to try things. Every answer explains the principle.'),
    el('h3', {}, '1. What to practise'), tileBox,
    el('h3', {}, '2. How hard'), levelBox, levelHint,
    el('details', { class: 'how' }, el('summary', {}, 'Advanced: pick one exact drill'),
      el('div', { class: 'controls' }, el('label', { for: 'gen' }, 'Source '), genSel, ' ', el('label', { for: 'diff' }, 'Level '), diffSel)),
    el('div', { class: 'controls practice-go' }, start, ' ', stop, ' ', score), current, summary, stage);
  refresh();

  async function loop(mine: AbortController): Promise<void> {
    while (!mine.signal.aborted) {
      const seed = Math.floor(Math.random() * 2 ** 31);
      const difficulty = Number(diffSel.value) as Difficulty;
      const q = makeQuestion(seed, difficulty);
      const out = await runQuestion(stage, q, { progressLabel: `Question ${tally.total + 1}`, signal: mine.signal, scored: false });
      if (mine.signal.aborted) return;
      tally.total++;
      if (out.correct) tally.right++;
      score.textContent = `Score: ${tally.right}/${tally.total}`;
    }
  }

  return () => ctl.abort();
}
