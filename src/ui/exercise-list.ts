import { bundledExercises, bundledModules } from '../core/content-bundle';
import { attemptStore } from '../exercises/attempts';
import { el } from './dom';
import { exerciseIndex, nextExercise, passedCount, summariseAttempts, type StatusMap } from './exercises-model';
import { icon, moduleHue } from './home-art';
import { topicLinks } from './topic-links';

/**
 * `#/exercises`: every exercise as a card per topic, with canvas size, palette rule, a teaser, the best saved result
 * and a Continue button. `#/exercises?topic=<moduleId>` shows one topic. "Passed" = a saved attempt passed every check.
 */
export function mountExerciseList(host: HTMLElement): void {
  const mods = [...bundledModules()].sort((a, b) => a.def.order - b.def.order);
  const all = exerciseIndex(mods, bundledExercises());
  const topic = new URLSearchParams(location.hash.split('?')[1] ?? '').get('topic');
  const shownMods = mods.filter((m) => (!topic || m.def.id === topic) && all.some((e) => e.moduleId === m.def.id));
  const one = topic ? shownMods[0] : undefined;
  const scope = one ? all.filter((e) => e.moduleId === one.def.id) : all;

  const body = el('div', {});
  host.append(
    el('h2', {}, one ? `Exercises: ${one.def.title}` : 'Exercises'),
    ...(one ? [el('p', { class: 'note' }, el('a', { href: '#/exercises' }, 'All exercises'))] : []),
    el('p', {}, 'Draw it yourself, then get it checked by code. Saved attempts become your portfolio.'),
    el('details', { class: 'how' }, el('summary', {}, 'How an exercise works'),
      el('ol', {},
        el('li', {}, 'Read the brief and the checklist of what will be checked.'),
        el('li', {}, 'Draw it in the built-in editor (canvases up to 64×64) or in your own pixel art editor and export a PNG at 1× scale.'),
        el('li', {}, 'The rules that code can measure are checked at once, with the problem pixels circled.'),
        el('li', {}, 'Answer the self-review, save the attempt, and optionally copy a review packet to paste into a chat with Claude.'))),
    body);

  const render = (st: StatusMap): void => {
    const next = nextExercise(scope, st);
    const done = passedCount(scope, st);
    body.replaceChildren(
      el('div', { class: 'lessons-head' },
        el('p', { class: 'lessons-count' }, el('strong', {}, `${done} of ${scope.length}`), ' passed'),
        el('div', { class: 'tile-bar', role: 'img', 'aria-label': `${done} of ${scope.length} exercises passed` }, el('span', { style: `width:${scope.length ? Math.round((done / scope.length) * 100) : 0}%` })),
        next ? el('a', { class: 'next-btn linkbtn', href: `#/exercise/${next.id}` }, `${done === 0 && st.size === 0 ? 'Start with' : 'Continue with'} “${next.title}”`)
          : el('p', { class: 'note' }, 'Every exercise here is passed. Open any of them again below.')),
      el('div', { class: 'lesson-cards' }, ...shownMods.map((m) => {
        const entries = all.filter((e) => e.moduleId === m.def.id);
        const links = topicLinks(mods, m.def.id);
        return el('section', { class: 'lesson-card', 'aria-label': m.def.title },
          el('header', {},
            el('span', { class: 'tile-icon', style: `--h:${moduleHue(m.def.id)}` }, icon(m.def.id, 2, moduleHue(m.def.id))),
            el('h3', {}, m.def.title),
            el('span', { class: 'lesson-done' }, `${passedCount(entries, st)}/${entries.length}`)),
          el('ul', { class: 'lesson-rows' }, ...entries.map((e) => {
            const s = st.get(e.id);
            const mark = s?.passed ? '✓' : s ? '◐' : '○';
            const state = s?.passed ? 'passed' : s ? `attempted, best ${s.bestPassed} of ${s.bestTotal} checks` : 'not started';
            return el('li', {}, el('a', { class: `lesson-row${s?.passed ? ' read' : ''}`, href: `#/exercise/${e.id}` },
              el('span', { class: 'lesson-mark', 'aria-hidden': 'true' }, mark),
              el('span', { class: 'lesson-text' },
                el('strong', {}, e.title, e.boss ? el('span', { class: 'badge boss-badge' }, 'boss') : null, el('span', { class: 'sr-only' }, ` (${state})`)),
                el('span', { class: 'lesson-teaser' }, e.teaser),
                el('span', { class: 'ex-meta' }, `${e.w}×${e.h} · ${e.colours} · ${e.checks} check${e.checks === 1 ? '' : 's'}`)),
              el('span', { class: 'lesson-min' }, s ? `${s.bestPassed}/${s.bestTotal}` : '')));
          })),
          el('p', { class: 'lesson-after' }, 'Before you draw: ',
            links.lessons ? el('a', { href: links.lessons }, 'Lessons') : '', links.lessons && links.practice ? ' · ' : '',
            links.practice ? el('a', { href: links.practice }, 'Practice') : ''));
      })));
  };
  render(new Map());
  attemptStore.all().then((list) => render(summariseAttempts(list))).catch(() => { /* storage unavailable: no statuses */ });
}
