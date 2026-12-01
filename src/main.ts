import { loadProgress, exportProgress, importProgress, saveProgress } from './core/progress';

const app = document.getElementById('app')!;
let progress = loadProgress();

function render(): void {
  app.replaceChildren();
  const h1 = document.createElement('h1');
  h1.textContent = 'Pixel Drills';
  const p = document.createElement('p');
  p.textContent = 'Skeleton running. Sessions arrive in milestone 2.';

  const exportBtn = document.createElement('button');
  exportBtn.textContent = 'Export progress';
  exportBtn.onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportProgress(progress)], { type: 'application/json' }));
    a.download = 'progress-pixel-drills.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'application/json';
  file.ariaLabel = 'Import progress';
  file.onchange = async () => {
    const f = file.files?.[0];
    if (!f) return;
    const r = importProgress(await f.text());
    if (r.ok) { progress = r.progress; saveProgress(progress); render(); }
    else alert(`Import failed: ${r.error}`);
  };
  app.append(h1, p, exportBtn, file);
}
render();
