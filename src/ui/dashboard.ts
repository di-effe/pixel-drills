import { bundledExercises, bundledModules } from '../core/content-bundle';
import type { Progress } from '../core/progress';
import { allSources } from '../session/sources';
import { dueCount, isNewLearner, moduleMap, type ModuleRow } from './dashboard-model';
import { attemptStore } from '../exercises/attempts';
import { el } from './dom';
import { heroForms, icon, moduleHue } from './home-art';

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

  const isNew = isNewLearner(progress);
  const first = [...mods].sort((a, b) => a.def.order - b.def.order).find((m) => m.def.lessons.length);
  const firstLesson = first ? `#/lesson/${first.def.id}/${first.def.lessons[0]}` : '#/lessons';
  const firstExercise = first ? bundledExercises().filter((e) => e.moduleId === first.def.id && !e.exercise.id.startsWith('boss'))
    .sort((a, b) => (a.exercise.order ?? 99) - (b.exercise.order ?? 99))[0] : undefined;

  const hero = el('section', { class: 'hero', 'aria-label': 'Welcome' },
    el('div', { class: 'hero-text' },
      el('p', { class: 'hero-title', role: 'heading', 'aria-level': '2' }, 'Train your eye for pixel art.'),
      el('p', { class: 'hero-tag' }, 'Short drills, real theory, no account.'),
      el('div', { class: 'today' },
        el('a', { class: 'next-btn linkbtn', href: '#/session/10' }, isNew ? 'Start a first session' : "Start today's session"),
        el('span', { class: 'sizes' }, ' or ', el('a', { href: '#/session/5' }, '5'), ' · ', el('a', { href: '#/session/20' }, '20')),
        el('p', { class: 'stats' },
          el('span', {}, `🔥 ${streak} day${streak === 1 ? '' : 's'}`), ' · ',
          el('span', {}, due ? `${due} skill${due === 1 ? '' : 's'} due` : 'nothing due')))),
    heroForms(3));

  // The same words as the menu: Lessons, Practice, Exercises, Session. Numbered: the suggested order.
  const way = (n: number, kind: string, hue: number, title: string, line: string, href: string, badge?: string): HTMLElement =>
    el('a', { class: 'way', href }, icon(kind, 4, hue), el('span', { class: 'way-body' },
      el('strong', {}, el('span', { class: 'way-num' }, String(n)), title, badge ? el('span', { class: 'badge' }, badge) : null), el('span', { class: 'way-line' }, line)));
  const ways = el('div', { class: 'ways' },
    way(1, 'learn', 215, 'Lessons', 'Read short theory pages with live demos.', firstLesson, isNew ? 'start here' : undefined),
    way(2, 'practise', 8, 'Practice', 'Drill questions. Nothing is recorded.', '#/practice'),
    way(3, 'draw', 150, 'Exercises', 'Draw it yourself, checked by code.', '#/exercises'),
    way(4, 'session', 280, 'Session', 'Mixed questions picked for you. Counts.', '#/session/10'));
  const how = el('details', { class: 'how' }, el('summary', {}, 'How Pixel Drills works'), ...howItWorks());

  host.append(hero, el('h2', {}, 'The path'), ways, how,
    el('h2', {}, 'Topics'),
    el('p', { class: 'note' }, 'The path above, one topic at a time. Every topic has its own lessons, practice and exercises, and ends with a boss check. The squares are its skills, filled by how well you know them: ★ mastered, ⏰ review due.'),
    el('div', { class: 'tiles' }, ...rows.map((r) => moduleTile(r, topicLinks(mods, r.id), bossOf.get(r.id), progress.bosses[r.id]))),
    portfolio,
    el('p', { class: 'note' }, 'Early version: expect rough edges. Progress lives in this browser; ', el('a', { href: '#/settings' }, 'Settings'), ' has backup and restore.'));
}

/** Where each step of the path goes for one topic; a step is left out when the topic has nothing for it. */
function topicLinks(mods: ReturnType<typeof bundledModules>, id: string): { lessons?: string; practice?: string; exercises?: string } {
  const m = mods.find((x) => x.def.id === id);
  const skills = new Set(m?.def.skills.map((k) => k.id));
  const hasPractice = allSources().some((s) => s.skills.some((k) => skills.has(k)));
  const hasExercises = bundledExercises().some((e) => e.moduleId === id);
  return {
    lessons: m?.def.lessons[0] ? `#/lesson/${id}/${m.def.lessons[0]}` : undefined,
    practice: hasPractice ? `#/practice?topic=${id}` : undefined,
    exercises: hasExercises ? `#/exercises?topic=${id}` : undefined,
  };
}

/** The long explanation, kept out of the way until asked for. */
function howItWorks(): HTMLElement[] {
  return [
    el('p', {}, 'Every answer, right or wrong, comes with the theory behind it. You draw in a pixel art editor (or the built-in one); the app checks what code can measure.'),
    el('ul', {},
      el('li', {}, el('a', { href: '#/lessons' }, 'Lessons'), ': short theory pages with live demos, in course order.'),
      el('li', {}, el('a', { href: '#/practice' }, 'Practice'), ': pick a topic and drill it as long as you like. Nothing is recorded, so it is the safe place to start.'),
      el('li', {}, el('a', { href: '#/exercises' }, 'Exercises'), ': drawing assignments with a checklist. Draw in the built-in editor or in Aseprite.'),
      el('li', {}, 'Session: a mixed set of questions picked by spaced repetition. It counts towards your progress.'),
      el('li', {}, 'Boss check: a timed quiz at the end of each module.')),
  ];
}

/** One topic as a tile: icon, title, overall mastery bar, skills as squares, and its own four steps. */
function moduleTile(row: ModuleRow, links: { lessons?: string; practice?: string; exercises?: string }, boss?: { minScore: number }, record?: { best: number; passedAt?: string }): HTMLElement {
  const pct = row.mastery === undefined ? 0 : Math.round(row.mastery * 100);
  const label = row.mastery === undefined ? 'no drills yet' : `${pct}% mastery`;
  const step = (text: string, href?: string): Node | null => (href ? el('a', { href }, text) : null);
  const bossText = record ? `Boss ${Math.round(record.best * 100)}%${record.passedAt ? ' ✓' : ''}` : 'Boss';
  return el('section', { class: 'tile', 'aria-label': `${row.title}, ${label}` },
    el('div', { class: 'tile-main' },
      el('span', { class: 'tile-icon', style: `--h:${moduleHue(row.id)}` }, icon(row.id, 3, moduleHue(row.id))),
      el('span', { class: 'tile-title' }, row.title)),
    el('div', { class: 'tile-bar', role: 'img', 'aria-label': label }, el('span', { style: `width:${pct}%` })),
    el('div', { class: 'dots' }, ...row.skills.map((s) => {
      const l = !s.hasContent ? 'no drills yet' : `${Math.round(s.mastery * 100)}%${s.mastered ? ', mastered' : ''}${s.status === 'due' ? ', review due' : ''}${s.status === 'new' ? ', not started' : ''}`;
      return el('span', { class: `dot${s.hasContent ? '' : ' empty'}${s.mastered ? ' mastered' : ''}${s.status === 'due' ? ' due' : ''}`, style: `--m:${s.mastery.toFixed(2)}`, title: `${s.title}: ${l}`, role: 'img', 'aria-label': `${s.title}: ${l}` }, s.mastered ? '★' : s.status === 'due' ? '⏰' : '');
    })),
    el('nav', { class: 'tile-steps', 'aria-label': `${row.title}: steps` },
      step('Lessons', links.lessons), step('Practice', links.practice), step('Exercises', links.exercises), boss ? step(bossText, `#/boss/${row.id}`) : null));
}
