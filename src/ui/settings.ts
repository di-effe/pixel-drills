import { bundledModules } from '../core/content-bundle';
import { exportProgress, importProgress, type Progress } from '../core/progress';
import { resetModule } from './dashboard-model';
import { attemptsFromJson, attemptsToJson, attemptStore } from '../exercises/attempts';
import { backupAge, describeProgress, lastBackup, markBackup, type BackupKind } from './backup-model';
import { el } from './dom';

/** A message to show after the page re-renders (a restore re-renders Settings, which would otherwise wipe it). */
let notice: string | undefined;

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

  const download = (name: string, json: string): void => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const lastLines = new Map<BackupKind, HTMLElement>();
  const refreshLast = (kind: BackupKind): void => {
    const age = backupAge(lastBackup(kind), new Date());
    const line = lastLines.get(kind)!;
    line.className = age.stale ? 'backup-last stale' : 'backup-last';
    line.textContent = `Last backup from this browser: ${age.text}.${age.stale ? ' Time for a new one.' : ''}`;
  };
  const lastLine = (kind: BackupKind): HTMLElement => { const line = el('p', {}); lastLines.set(kind, line); refreshLast(kind); return line; };
  /** A visible "Restore from file" button that opens a hidden file chooser; the chosen file is handed to `onFile`. */
  const restoreControl = (label: string, onFile: (f: File) => Promise<void>): { button: HTMLButtonElement; input: HTMLInputElement } => {
    const input = el('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', tabindex: -1, 'aria-label': label }) as HTMLInputElement;
    input.onchange = async () => { const f = input.files?.[0]; input.value = ''; if (f) await onFile(f); };
    const button = el('button', { type: 'button', class: 'restore-btn', onclick: () => input.click() }, label) as HTMLButtonElement;
    return { button, input };
  };

  // --- progress
  const msg = el('p', { class: 'note backup-msg', 'aria-live': 'polite' }, notice ?? '');
  notice = undefined;
  const exportBtn = el('button', {
    type: 'button', class: 'next-btn',
    onclick: () => { download('progress-pixel-drills.json', exportProgress(deps.progress)); markBackup('progress'); refreshLast('progress'); msg.textContent = `Backup saved to your downloads as progress-pixel-drills.json (${describeProgress(deps.progress)}).`; },
  }, 'Back up progress');
  const progressRestore = restoreControl('Restore progress from file…', async (f) => {
    const r = importProgress(await f.text());
    if (!r.ok) { msg.textContent = `Restore failed: that file is not a Pixel Drills progress backup. Nothing was changed.`; return; }
    const ok = confirm(`Replace ALL progress in this browser with this backup?\n\nIn the file: ${describeProgress(r.progress)}.\nHere now: ${describeProgress(deps.progress)}.\n\nThis cannot be undone. (Tip: back up the current progress first.)`);
    if (!ok) { msg.textContent = 'Restore cancelled. Nothing was changed.'; return; }
    notice = `Progress restored from ${f.name}: ${describeProgress(r.progress)}.`;
    deps.save(r.progress); deps.refresh();
  });

  // --- portfolio
  const pmsg = el('p', { class: 'note backup-msg', 'aria-live': 'polite' }, '');
  const pExport = el('button', {
    type: 'button', class: 'next-btn',
    onclick: async () => {
      try {
        const all = await attemptStore.all();
        download('portfolio-pixel-drills.json', attemptsToJson(all));
        markBackup('portfolio'); refreshLast('portfolio');
        pmsg.textContent = `Backup saved to your downloads as portfolio-pixel-drills.json (${all.length} attempt${all.length === 1 ? '' : 's'}).`;
      } catch { pmsg.textContent = 'Backup failed: browser storage is unavailable.'; }
    },
  }, 'Back up portfolio');
  const portfolioRestore = restoreControl('Restore portfolio from file…', async (f) => {
    const r = attemptsFromJson(await f.text());
    if (!r.ok) { pmsg.textContent = `Restore failed: that file is not a Pixel Drills portfolio backup. Nothing was changed.`; return; }
    try {
      const n = await attemptStore.importAll(r.attempts);
      pmsg.textContent = `Portfolio restored from ${f.name}: ${n.added} new attempt${n.added === 1 ? '' : 's'} added${n.replaced ? `, ${n.replaced} already here and replaced by the file's copy` : ''}. Your other attempts were kept.`;
    } catch { pmsg.textContent = 'Restore failed: browser storage is unavailable.'; }
  });

  const card = (title: string, ...kids: (Node | string)[]): HTMLElement => el('section', { class: 'backup-card', 'aria-label': title }, el('h4', {}, title), ...kids.map((k) => (typeof k === 'string' ? el('p', {}, k) : k)));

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
    el('h3', {}, 'Backup and restore'),
    el('p', {}, 'Pixel Drills has no account and no server. Everything you do is stored in this browser on this device only. Clearing the site data, using a private window, or switching browser or computer loses it. A backup is a small file you keep yourself, and a restore puts it back.'),
    card('Progress',
      'What it holds: your skill mastery and review schedule, streak, boss check results, and these settings.',
      lastLine('progress'),
      el('p', {}, el('strong', {}, 'Back up'), ' downloads progress-pixel-drills.json.'),
      el('p', {}, exportBtn),
      el('p', {}, el('strong', {}, 'Restore'), ' opens a backup file and ', el('strong', {}, 'replaces'), ' all current progress with it. You see a summary of both and must confirm first.'),
      el('p', {}, progressRestore.button, progressRestore.input), msg),
    card('Portfolio (exercise attempts)',
      'What it holds: every attempt you saved on an exercise page: the PNG, check results, self-review answers and pasted feedback. It is stored separately from progress, so it has its own backup.',
      lastLine('portfolio'),
      el('p', {}, el('strong', {}, 'Back up'), ' downloads portfolio-pixel-drills.json. It can be large if you have many attempts.'),
      el('p', {}, pExport),
      el('p', {}, el('strong', {}, 'Restore'), ' ', el('strong', {}, 'adds'), ' the attempts from a file to the ones you already have. An attempt that exists in both is replaced by the file\'s copy; nothing else is deleted.'),
      el('p', {}, portfolioRestore.button, portfolioRestore.input), pmsg),
    el('p', { class: 'note' }, 'Not included in either backup: unfinished drawings in the exercise editor (kept as drafts in this browser). Download the PNG from the editor to keep one.'),
    el('h3', {}, 'Reset a module'),
    el('ul', {}, ...resets));
}
