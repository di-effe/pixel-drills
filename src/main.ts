import './ui/style.css';
import './generators';
import './questions';
import { loadProgress, exportProgress, importProgress, saveProgress } from './core/progress';
import { el } from './ui/dom';
import { mountPractice } from './ui/practice';
import { mountSession } from './ui/session';

const app = document.getElementById('app')!;
let progress = loadProgress();
let unmount: (() => void) | undefined;

function home(host: HTMLElement): void {
  const exportBtn = el('button', {
    type: 'button',
    onclick: () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([exportProgress(progress)], { type: 'application/json' }));
      a.download = 'progress-pixel-drills.json';
      a.click();
      URL.revokeObjectURL(a.href);
    },
  }, 'Export progress');

  const file = el('input', { type: 'file', accept: 'application/json', 'aria-label': 'Import progress' });
  file.onchange = async () => {
    const f = file.files?.[0];
    if (!f) return;
    const r = importProgress(await f.text());
    if (r.ok) { progress = r.progress; saveProgress(progress); route(); }
    else alert(`Import failed: ${r.error}`);
  };
  host.append(
    el('p', {}, 'Train your eye for pixel art with short drills. Every answer comes with the theory behind it.'),
    el('p', {}, el('a', { class: 'next-btn linkbtn', href: '#/session/10' }, "Start today's session (10 questions)"), ' ',
      el('a', { href: '#/session/5' }, '5'), ' · ', el('a', { href: '#/session/20' }, '20')),
    el('p', {}, 'Or pick a topic yourself in ', el('a', { href: '#/practice' }, 'Practice'), '. The module map and spaced repetition arrive in the next milestone.'),
    exportBtn, ' ', file);
}

function route(): void {
  unmount?.();
  unmount = undefined;
  const page = el('main');
  const nav = el('nav', {}, el('h1', {}, 'Pixel Drills'), el('a', { href: '#/' }, 'Home'), el('a', { href: '#/session/10' }, 'Session'), el('a', { href: '#/practice' }, 'Practice'));
  app.replaceChildren(nav, page);
  const sessionN = /^#\/session(?:\/(\d+))?$/.exec(location.hash);
  if (sessionN) unmount = mountSession(page, Math.min(50, Math.max(1, Number(sessionN[1] ?? 10))), route, {
    progress,
    save: (p) => { progress = p; saveProgress(p); },
  });
  else if (location.hash.startsWith('#/practice')) unmount = mountPractice(page);
  else if (location.hash.startsWith('#/lesson/')) page.append(el('p', {}, 'Lessons arrive with the lesson reader (milestone 4).'));
  else home(page);
}
window.addEventListener('hashchange', route);
route();
