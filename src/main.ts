import './ui/style.css';
import './generators';
import './questions';
import { loadProgress, exportProgress, importProgress, saveProgress } from './core/progress';
import { el } from './ui/dom';
import { mountPractice } from './ui/practice';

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
    el('p', {}, 'Train your eye for pixel art. Sessions and the module map arrive in a later milestone; for now, try ',
      el('a', { href: '#/practice' }, 'Practice'), '.'),
    exportBtn, ' ', file);
}

function route(): void {
  unmount?.();
  unmount = undefined;
  const page = el('main');
  const nav = el('nav', {}, el('h1', {}, 'Pixel Drills'), el('a', { href: '#/' }, 'Home'), el('a', { href: '#/practice' }, 'Practice'));
  app.replaceChildren(nav, page);
  if (location.hash.startsWith('#/practice')) unmount = mountPractice(page);
  else if (location.hash.startsWith('#/lesson/')) page.append(el('p', {}, 'Lessons arrive with the lesson reader (milestone 4).'));
  else home(page);
}
window.addEventListener('hashchange', route);
route();
