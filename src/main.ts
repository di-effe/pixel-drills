import './ui/style.css';
import './generators';
import './graders';
import './questions';
import { loadProgress, saveProgress, type Progress } from './core/progress';
import { mountBoss } from './ui/boss';
import { mountHome } from './ui/dashboard';
import './ui/demos';
import { mountExercise, mountExerciseList } from './ui/exercise';
import { mountLesson, mountLessonList } from './ui/lesson';
import { debug } from './ui/debug';
import { el } from './ui/dom';
import { mountPractice } from './ui/practice';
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
const save = (p: Progress): void => { progress = p; saveProgress(p); applySettings(p); };
applySettings(progress);

function route(): void {
  unmount?.();
  unmount = undefined;
  const page = el('main');
  const nav = el('nav', {}, el('h1', {}, 'Pixel Drills'),
    el('a', { href: '#/' }, 'Home'), el('a', { href: '#/lessons' }, 'Lessons'), el('a', { href: '#/practice' }, 'Practice'),
    el('a', { href: '#/exercises' }, 'Exercises'), el('a', { href: '#/session/10' }, 'Session'), el('a', { href: '#/settings' }, 'Settings'));
  app.replaceChildren(nav, page);
  const sessionN = /^#\/session(?:\/(\d+))?$/.exec(location.hash);
  if (sessionN) unmount = mountSession(page, Math.min(50, Math.max(1, Number(sessionN[1] ?? 10))), route, { progress, save });
  else if (location.hash.startsWith('#/boss/')) unmount = mountBoss(page, decodeURIComponent(location.hash.slice('#/boss/'.length)), route, { progress, save });
  else if (location.hash.startsWith('#/exercise/')) unmount = mountExercise(page, decodeURIComponent(location.hash.slice('#/exercise/'.length)));
  else if (location.hash === '#/exercises') mountExerciseList(page);
  else if (location.hash.startsWith('#/practice')) unmount = mountPractice(page);
  else if (location.hash.startsWith('#/settings')) mountSettings(page, { progress, save, refresh: route });
  else if (location.hash === '#/lessons') mountLessonList(page);
  else if (location.hash.startsWith('#/lesson/')) unmount = mountLesson(page, location.hash.slice('#/lesson/'.length));
  else mountHome(page, progress);
}
window.addEventListener('hashchange', route);
route();
