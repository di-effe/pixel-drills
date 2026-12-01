import { bundledExercises, bundledModules } from '../core/content-bundle';
import type { Progress } from '../core/progress';
import { allSources } from '../session/sources';
import { dueCount, isNewLearner, moduleMap, type ModuleRow } from './dashboard-model';
import { attemptStore } from '../exercises/attempts';
import { el } from './dom';

export function mountHome(host: HTMLElement, progress: Progress): void {
  const mods = bundledModules();
  const contentSkills = new Set(allSources().flatMap((s) => s.skills));
  const rows = moduleMap(mods.map((m) => ({ id: m.def.id, title: m.def.title, order: m.def.order, skills: m.def.skills })), contentSkills, progress, new Date());
  const due = dueCount(rows);
  const bossOf = new Map(mods.filter((m) => m.def.boss).map((m) => [m.def.id, m.def.boss!]));
  const streak = progress.streak.count;

  const portfolio = el('section', { 'aria-label': 'Latest portfolio pieces' });
  void attemptStore.latest(6).then((list) => {
    if (!list.length) return;
    portfolio.append(el('h2', {}, 'Latest portfolio pieces'),
      el('div', { class: 'gallery' }, ...list.map((a) => el('figure', {},
        el('a', { href: `#/exercise/${a.exerciseId}` }, el('img', { src: a.png, alt: `${a.exerciseId}, ${a.at.slice(0, 10)}`, class: 'attempt-img' })),
        el('figcaption', {}, `${a.exerciseId} · ${a.at.slice(0, 10)} · ${a.passed}/${a.total}`)))));
  }).catch(() => { /* storage unavailable: no portfolio section */ });

  host.append(
    welcome(mods, isNewLearner(progress)),
    el('div', { class: 'today' },
      el('a', { class: 'next-btn linkbtn', href: '#/session/10' }, "Start today's session (10 questions)"),
      el('span', { class: 'sizes' }, ' or ', el('a', { href: '#/session/5' }, '5'), ' · ', el('a', { href: '#/session/20' }, '20')),
      el('p', { class: 'stats' },
        el('span', {}, `🔥 Streak: ${streak} day${streak === 1 ? '' : 's'}`), ' · ',
        el('span', {}, due ? `${due} skill${due === 1 ? '' : 's'} due for review` : 'Nothing due, sessions will mix new and older skills'))),
    el('h2', {}, 'Module map'),
    el('p', { class: 'note' }, 'Each box is one skill; the number is your mastery (0 to 100). ★ mastered, ⏰ review due, – no drills yet.'),
    ...rows.map((r) => moduleCard(r, bossOf.get(r.id), progress.bosses[r.id])),
    portfolio,
    el('p', {}, 'Or pick a topic yourself in ', el('a', { href: '#/practice' }, 'Practice'), '. ', el('a', { href: '#/settings' }, 'Settings'), ' has export and import.'));
}

/** The first module that has lessons, with its first lesson and first non-boss exercise: the suggested starting point. */
function welcome(mods: ReturnType<typeof bundledModules>, isNew: boolean): HTMLElement {
  const first = [...mods].sort((a, b) => a.def.order - b.def.order).find((m) => m.def.lessons.length);
  const lesson = first ? `#/lesson/${first.def.id}/${first.def.lessons[0]}` : '#/practice';
  const exercise = first ? bundledExercises().filter((e) => e.moduleId === first.def.id && !e.exercise.id.startsWith('boss'))
    .sort((a, b) => (a.exercise.order ?? 99) - (b.exercise.order ?? 99))[0] : undefined;
  const body = [
    el('p', {}, 'Pixel Drills trains your eye for pixel art with short drills. Every answer, right or wrong, comes with the theory behind it. You draw in a pixel art editor (or the built-in one); the app checks what code can measure.'),
    el('h3', {}, 'What you can do here'),
    el('ul', {},
      el('li', {}, el('a', { href: '#/lessons' }, 'Lessons'), ': short theory pages with live demos, in course order.'),
      el('li', {}, el('a', { href: '#/practice' }, 'Practice'), ': pick a topic and drill it as long as you like. Nothing is recorded, so it is the safe place to start.'),
      el('li', {}, el('a', { href: '#/exercises' }, 'Exercises'), ': drawing assignments with a checklist. Draw in the built-in editor or in Aseprite, and the app checks the result.'),
      el('li', {}, 'Daily session (below): a mixed set of questions picked by spaced repetition. It counts towards your progress.'),
      el('li', {}, 'Module map (below): your mastery per skill, and a boss check for each module.')),
    el('h3', {}, 'Suggested start'),
    el('ol', {},
      el('li', {}, 'Read the first lesson', first ? ` (${first.def.title})` : '', ': ', el('a', { href: lesson }, 'open it'), ' (all of them are under ', el('a', { href: '#/lessons' }, 'Lessons'), ').'),
      el('li', {}, 'Try a few questions in ', el('a', { href: '#/practice' }, 'Practice'), '.'),
      el('li', {}, exercise ? el('span', {}, 'Do your first exercise: ', el('a', { href: `#/exercise/${exercise.exercise.id}` }, exercise.exercise.title), '.') : 'Try an exercise.'),
      el('li', {}, 'Then start your first session.')),
    el('p', { class: 'note' }, 'Early version: expect rough edges. Your progress is stored in this browser; Settings has export and import.'),
  ];
  const d = el('details', { class: 'welcome today' }, el('summary', {}, isNew ? 'Welcome to Pixel Drills' : 'How Pixel Drills works'), ...body);
  if (isNew) d.setAttribute('open', '');
  return d;
}

function moduleCard(row: ModuleRow, boss?: { minScore: number }, record?: { best: number; passedAt?: string }): HTMLElement {
  const pct = row.mastery === undefined ? 'no drills yet' : `${Math.round(row.mastery * 100)}% mastery`;
  return el('section', { class: 'module-card', 'aria-label': row.title },
    el('h3', {}, row.title, el('span', { class: 'mod-pct' }, ` ${pct}`)),
    el('div', { class: 'heat-strip' }, ...row.skills.map((s) => {
      const label = !s.hasContent ? 'no drills yet' : `${Math.round(s.mastery * 100)}%${s.mastered ? ', mastered' : ''}${s.status === 'due' ? ', review due' : ''}${s.status === 'new' ? ', not started' : ''}`;
      return el('span', {
        class: `heat${s.hasContent ? '' : ' empty'}${s.mastered ? ' mastered' : ''}`,
        style: `--m:${s.mastery.toFixed(2)}`,
        title: `${s.title}: ${label}`,
        role: 'img', 'aria-label': `${s.title}: ${label}`,
      }, s.hasContent ? String(Math.round(s.mastery * 100)) : '–', s.mastered ? '★' : s.status === 'due' ? '⏰' : '');
    })),
    boss ? el('p', { class: 'note' },
      el('a', { href: `#/boss/${row.id}` }, 'Boss check'),
      record ? ` · best ${Math.round(record.best * 100)}%${record.passedAt ? ' ✓ passed' : ` (need ${Math.round(boss.minScore * 100)}%)`}` : ` · need ${Math.round(boss.minScore * 100)}% to pass`) : null);
}
