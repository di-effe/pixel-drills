import './ui/style.css';
import './generators';
import './graders';
import './questions';
import { loadProgress, saveProgress, type Progress } from './core/progress';
import { mountBoss } from './ui/boss';
import { mountHome } from './ui/dashboard';
import './ui/demos';
import { mountExercise } from './ui/exercise';
import { mountExerciseList } from './ui/exercise-list';
import { mountLesson } from './ui/lesson';
import { mountLessonList } from './ui/lesson-list';
import { debug } from './ui/debug';
import { el } from './ui/dom';
import { mountPractice } from './ui/practice';
import { mountMistakes } from './ui/mistakes';
import { mountSession } from './ui/session';
import { mountSettings } from './ui/settings';
import { zoom } from './ui/zoom-state';

const app = document.getElementById('app')!;
let progress = loadProgress();
let unmount: (() => void) | undefined;

/** Settings that act outside the page content: theme, default zoom, debug. */
function applySettings(p: Progress): void {
  if (p.settings.theme === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = p.settings.theme;
  if (p.settings.textSize === 'normal') delete document.documentElement.dataset.text;
  else document.documentElement.dataset.text = p.settings.textSize;
  zoom.set(p.settings.defaultZoom === 'large');
  debug.set(p.settings.debug);
}
const save = (p: Progress): void => {
  const settingsChanged = p.settings !== progress.settings; // only a settings change or a restore makes a new object; saving a miss must not reset the zoom level
  progress = p; saveProgress(p);
  if (settingsChanged) applySettings(p);
};
applySettings(progress);

const TEXT_SIZES = ['normal', 'large', 'xlarge'] as const;
const TEXT_NAMES = { normal: 'normal', large: 'large', xlarge: 'extra large' } as const;

/** A− / A+ in the menu: steps the text size through Settings' three levels without reloading the page (a session in progress stays). */
function textSizeControls(): HTMLElement {
  const status = el('span', { class: 'sr-only', 'aria-live': 'polite' });
  const minus = el('button', { type: 'button', class: 'text-btn', 'aria-label': 'Smaller text', title: 'Smaller text' }, 'A−') as HTMLButtonElement;
  const plus = el('button', { type: 'button', class: 'text-btn', 'aria-label': 'Larger text', title: 'Larger text' }, 'A+') as HTMLButtonElement;
  const refreshButtons = (): void => {
    const i = TEXT_SIZES.indexOf(progress.settings.textSize);
    minus.disabled = i <= 0; plus.disabled = i >= TEXT_SIZES.length - 1;
  };
  const step = (d: number): void => {
    const i = Math.min(TEXT_SIZES.length - 1, Math.max(0, TEXT_SIZES.indexOf(progress.settings.textSize) + d));
    save({ ...progress, settings: { ...progress.settings, textSize: TEXT_SIZES[i]! } });
    refreshButtons();
    status.textContent = `Text size: ${TEXT_NAMES[TEXT_SIZES[i]!]}`;
    if (location.hash.startsWith('#/settings')) route(); // the Settings dropdown must show the new value
  };
  minus.addEventListener('click', () => step(-1)); plus.addEventListener('click', () => step(1));
  refreshButtons();
  return el('span', { class: 'text-size', role: 'group', 'aria-label': 'Text size' }, minus, plus, status);
}

let lastHash: string | undefined;

function route(): void {
  unmount?.();
  unmount = undefined;
  const page = el('main');
  const nav = el('nav', {}, el('h1', {}, 'Pixel Drills'),
    el('a', { href: '#/' }, 'Home'), el('a', { href: '#/lessons' }, 'Lessons'), el('a', { href: '#/practice' }, 'Practice'),
    el('a', { href: '#/exercises' }, 'Exercises'), el('a', { href: '#/session/10' }, 'Session'), el('a', { href: '#/mistakes' }, 'Mistakes'), el('a', { href: '#/settings' }, 'Settings'), textSizeControls());
  const wip = el('div', { class: 'wip', role: 'note' },
    el('strong', {}, 'Work in progress. '), 'An early version, not ready for daily use: expect bugs, rough edges and unreviewed theory. Saved progress may need a restore after an update. ',
    el('a', { href: 'https://github.com/di-effe/pixel-drills/issues', target: '_blank', rel: 'noopener noreferrer' }, 'Report a problem'), '.');
  app.replaceChildren(nav, wip, page);
  // A new page starts at the top (otherwise it opens at the old scroll offset, mid-lesson); a lesson link with an anchor scrolls itself.
  if (location.hash !== lastHash) window.scrollTo(0, 0);
  lastHash = location.hash;
  const sessionN = /^#\/session(?:\/(\d+))?$/.exec(location.hash);
  if (sessionN) unmount = mountSession(page, Math.min(50, Math.max(1, Number(sessionN[1] ?? 10))), route, { progress, save });
  else if (location.hash.startsWith('#/boss/')) unmount = mountBoss(page, decodeURIComponent(location.hash.slice('#/boss/'.length)), route, { progress, save });
  else if (location.hash.startsWith('#/exercise/')) unmount = mountExercise(page, decodeURIComponent(location.hash.slice('#/exercise/'.length)));
  else if (location.hash === '#/exercises' || location.hash.startsWith('#/exercises?')) mountExerciseList(page);
  else if (location.hash === '#/mistakes') unmount = mountMistakes(page, { progress: () => progress, save });
  else if (location.hash.startsWith('#/practice')) unmount = mountPractice(page, { progress: () => progress, save });
  else if (location.hash.startsWith('#/settings')) mountSettings(page, { progress, save, refresh: route });
  else if (location.hash === '#/lessons') mountLessonList(page, progress);
  else if (location.hash.startsWith('#/lesson/')) unmount = mountLesson(page, location.hash.slice('#/lesson/'.length), { progress: () => progress, save });
  else mountHome(page, progress);
}
window.addEventListener('hashchange', route);
route();
