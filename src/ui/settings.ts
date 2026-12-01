import { bundledModules } from '../core/content-bundle';
import { exportProgress, importProgress, type Progress } from '../core/progress';
import { resetModule } from './dashboard-model';
import { attemptsFromJson, attemptsToJson, attemptStore } from '../exercises/attempts';
import { el } from './dom';

export interface SettingsDeps {
  progress: Progress;
  /** Persist and apply (theme, zoom and debug take effect at once). */
  save(p: Progress): void;
  /** Re-render the page after a change that affects what is shown. */
  refresh(): void;
}

export function mountSettings(host: HTMLElement, deps: SettingsDeps): void {
  const p = deps.progress;
  const set = (patch: Partial<Progress['settings']>): void => deps.save({ ...deps.progress, settings: { ...deps.progress.settings, ...patch } });

  const zoomSel = el('select', { id: 'set-zoom' },
    el('option', { value: 'large', selected: p.settings.defaultZoom === 'large' }, 'Large (learning)'),
    el('option', { value: '1x', selected: p.settings.defaultZoom === '1x' }, '1× (game scale)'));
  zoomSel.onchange = () => set({ defaultZoom: zoomSel.value as '1x' | 'large' });
  const themeSel = el('select', { id: 'set-theme' },
    ...(['auto', 'dark', 'light'] as const).map((t) => el('option', { value: t, selected: p.settings.theme === t }, t === 'auto' ? 'Follow the system' : t === 'dark' ? 'Dark' : 'Light')));
  themeSel.onchange = () => set({ theme: themeSel.value as 'auto' | 'dark' | 'light' });
  const SIZES = [['normal', 'Normal'], ['large', 'Large (125%)'], ['xlarge', 'Extra large (150%)']] as const;
  const textSel = el('select', { id: 'set-text' }, ...SIZES.map(([v, label]) => el('option', { value: v, selected: p.settings.textSize === v }, label)));
  textSel.onchange = () => set({ textSize: textSel.value as 'normal' | 'large' | 'xlarge' });
  const debugBox = el('input', { type: 'checkbox', id: 'set-debug', checked: p.settings.debug });
  debugBox.onchange = () => set({ debug: debugBox.checked });

  const exportBtn = el('button', {
    type: 'button',
    onclick: () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([exportProgress(deps.progress)], { type: 'application/json' }));
      a.download = 'progress-pixel-drills.json';
      a.click();
      URL.revokeObjectURL(a.href);
    },
  }, 'Export progress (JSON)');
  const msg = el('p', { class: 'note', 'aria-live': 'polite' }, '');
  const file = el('input', { type: 'file', accept: 'application/json', id: 'set-import', 'aria-label': 'Import progress file' });
  file.onchange = async () => {
    const f = file.files?.[0];
    if (!f) return;
    const r = importProgress(await f.text());
    if (r.ok) { deps.save(r.progress); deps.refresh(); } else msg.textContent = `Import failed: ${r.error}`;
  };

  const pmsg = el('p', { class: 'note', 'aria-live': 'polite' }, '');
  const pExport = el('button', {
    type: 'button',
    onclick: async () => {
      try {
        const all = await attemptStore.all();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([attemptsToJson(all)], { type: 'application/json' }));
        a.download = 'portfolio-pixel-drills.json';
        a.click();
        URL.revokeObjectURL(a.href);
        pmsg.textContent = `Exported ${all.length} attempt${all.length === 1 ? '' : 's'}.`;
      } catch { pmsg.textContent = 'Portfolio export failed: browser storage is unavailable.'; }
    },
  }, 'Export portfolio (JSON)');
  const pFile = el('input', { type: 'file', accept: 'application/json', id: 'set-import-portfolio', 'aria-label': 'Import portfolio file' });
  pFile.onchange = async () => {
    const f = pFile.files?.[0];
    if (!f) return;
    const r = attemptsFromJson(await f.text());
    if (!r.ok) { pmsg.textContent = `Import failed: ${r.error}`; return; }
    try {
      const n = await attemptStore.importAll(r.attempts);
      pmsg.textContent = `Imported ${n.added} new attempt${n.added === 1 ? '' : 's'}${n.replaced ? ` (${n.replaced} already there, replaced)` : ''}.`;
    } catch { pmsg.textContent = 'Import failed: browser storage is unavailable.'; }
  };

  const resets = bundledModules().map((m) => {
    const ids = m.def.skills.map((k) => k.id);
    const touched = ids.filter((k) => deps.progress.skills[k]).length;
    return el('li', {},
      `${m.def.title} (${touched} skill${touched === 1 ? '' : 's'} with progress) `,
      el('button', {
        type: 'button', disabled: touched === 0,
        onclick: () => {
          if (confirm(`Reset all progress for "${m.def.title}"? This cannot be undone (export first if unsure).`)) {
            deps.save(resetModule(deps.progress, ids));
            deps.refresh();
          }
        },
      }, 'Reset'));
  });

  host.append(
    el('h2', {}, 'Settings'),
    el('div', { class: 'settings-grid' },
      el('label', { for: 'set-zoom' }, 'Default zoom'), zoomSel,
      el('label', { for: 'set-theme' }, 'Theme'), themeSel,
      el('label', { for: 'set-text' }, 'Text size'), textSel,
      el('label', { for: 'set-debug' }, 'Debug: show seed and params'), debugBox),
    el('h3', {}, 'Your data'),
    el('p', {}, 'Progress lives in this browser. Export a backup now and then; import restores it.'),
    el('p', {}, exportBtn, ' ', file), msg,
    el('p', {}, 'Your exercise attempts (the PNGs, results and feedback) are stored separately and have their own backup.'),
    el('p', {}, pExport, ' ', pFile), pmsg,
    el('h3', {}, 'Reset a module'),
    el('ul', {}, ...resets));
}
