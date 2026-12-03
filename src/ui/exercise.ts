import { bundledExercises, bundledModules, bundledPalette } from '../core/content-bundle';
import { exerciseIndex, exerciseNeighbours, summariseAttempts } from './exercises-model';
import { topicLinks } from './topic-links';
import type { PixelImage, QuestionUi } from '../core/registry';
import { attemptStore, newAttemptId, rubricLines, type Attempt } from '../exercises/attempts';
import { describeCheck } from '../exercises/describe';
import { editorConfig } from '../exercises/editor-config';
import { reviewPacket } from '../exercises/review-packet';
import { runChecks, summarise, type CheckOutcome } from '../exercises/run';
import { PixelBuffer } from '../render/buffer';
import { mountDrawEditor, type DrawEditor } from './draw-editor';
import { el, inline } from './dom';
import { pixelFigureEx } from './figure';
import { zoom } from './zoom-state';

const MARK_COLOUR = { orphan: '#ff3b30', jaggy: '#ff9500', double: '#ffd60a', other: '#0a84ff' } as const;
const MARK_NAME = { orphan: 'orphan (red)', jaggy: 'jaggy (orange)', double: 'double (yellow)', other: 'other (blue)' } as const;

/** `#/exercise/<id>`: brief, checklist, PNG drop zone, annotated results, rubric, review packet, history. */
export function mountExercise(host: HTMLElement, id: string): () => void {
  const found = bundledExercises().find((e) => e.exercise.id === id);
  if (!found) {
    host.append(el('h2', {}, 'Exercise not found'), el('p', {}, el('a', { href: '#/exercises' }, 'Back to exercises')));
    return () => {};
  }
  const ex = found.exercise;
  const unsubs: (() => void)[] = [];
  const results = el('div', { class: 'ex-results', 'aria-live': 'polite' });
  const history = el('div', { class: 'ex-history' });

  const fileInput = el('input', { type: 'file', accept: 'image/png', id: 'ex-file', class: 'sr-only' }) as HTMLInputElement;
  const drop = el('label', { class: 'dropzone', for: 'ex-file', tabindex: 0 }, 'Drop your PNG here, or click to choose a file');
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); const f = e.dataTransfer?.files[0]; if (f) void submit(f); });
  fileInput.addEventListener('change', () => { const f = fileInput.files?.[0]; if (f) void submit(f); });

  const mods = bundledModules();
  const topicTitle = mods.find((m) => m.def.id === found.moduleId)?.def.title ?? found.moduleId;
  const passedBadge = el('span', { class: 'read-badge' }, '✓ Passed');
  passedBadge.hidden = true;
  const cfg = editorConfig(ex, bundledPalette);
  const drawSection = el('div', { class: 'draw-section' });
  let editor: DrawEditor | undefined;
  if (cfg.available) {
    const open = el('button', { type: 'button', class: 'next-btn', 'aria-expanded': 'false' }, 'Draw it here (built-in editor)');
    open.addEventListener('click', () => {
      if (editor) return;
      open.setAttribute('aria-expanded', 'true'); open.hidden = true;
      editor = mountDrawEditor({
        exerciseId: ex.id, config: cfg, decode: decodeImage,
        ui: { zoomLarge: () => zoom.large, onZoom: (cb) => unsubs.push(zoom.subscribe(cb)), onKey: () => {}, submit: () => {} },
        onCheck: (image, dataUrl) => { showResults(image, runChecks(ex, image, bundledPalette), dataUrl, `${ex.id}.png`); results.scrollIntoView({ block: 'nearest' }); },
      });
      drawSection.append(editor.root);
    });
    drawSection.append(open, el('p', { class: 'note' }, 'Optional: no extra software needed. A draft is kept in this browser.'));
  } else drawSection.append(el('p', { class: 'note' }, cfg.reason ?? 'The built-in editor is not available for this exercise.'));

  host.append(
    el('p', { class: 'note' }, el('a', { href: '#/exercises' }, 'Exercises'), ' › ', el('a', { href: `#/exercises?topic=${found.moduleId}` }, topicTitle), ` › ${ex.title}`),
    el('h2', {}, ex.title, ' ', passedBadge),
    el('div', { class: 'lesson' }, ...ex.brief.trim().split(/\n/).map((l) => el('p', {}, ...inline(l)))),
    el('h3', {}, 'What will be checked'),
    el('ul', {}, ...ex.autoChecks.map((c) => el('li', {}, describeCheck(c, ex)))),
    ...(ex.rubric.length ? [el('p', { class: 'note' }, `Plus ${ex.rubric.length} self-review question${ex.rubric.length === 1 ? '' : 's'} after the checks.`)] : []),
    drawSection, el('p', { class: 'note' }, 'Or draw in your own editor, export a PNG at 1× scale and drop it here:'),
    fileInput, drop, results,
    el('h3', {}, 'Your attempts'), history, footer());
  void renderHistory();

  /** The way on: previous/next exercise in course order, then lessons and practice for this topic. */
  function footer(): HTMLElement {
    const { prev, next } = exerciseNeighbours(exerciseIndex(mods, bundledExercises()), ex.id);
    const links = topicLinks(mods, found!.moduleId);
    return el('nav', { class: 'lesson-foot', 'aria-label': 'Where next' },
      el('div', { class: 'lesson-step' },
        prev ? el('a', { href: `#/exercise/${prev.id}` }, `← ${prev.title}`) : el('span', {}),
        next ? el('a', { href: `#/exercise/${next.id}`, class: 'lesson-next' }, `${next.title} →`) : el('span', {})),
      el('p', { class: 'lesson-after' }, `More on ${topicTitle}: `,
        links.lessons ? el('a', { href: links.lessons }, 'Lessons') : '', links.lessons && links.practice ? ' · ' : '',
        links.practice ? el('a', { href: links.practice }, 'Practice') : ''));
  }

  async function submit(file: File): Promise<void> {
    results.replaceChildren(el('p', {}, 'Reading the image…'));
    let img: PixelImage;
    try { img = await decodeImage(file); } catch (e) {
      results.replaceChildren(el('p', { class: 'verdict' }, '✗ Could not read that file'), el('p', {}, (e as Error).message));
      return;
    }
    const outcomes = runChecks(ex, img, bundledPalette);
    const dataUrl = await fileToDataUrl(file);
    showResults(img, outcomes, dataUrl, file.name);
  }

  function showResults(img: PixelImage, outcomes: CheckOutcome[], dataUrl: string, fileName: string): void {
    const sum = summarise(outcomes);
    const rubric: (boolean | undefined)[] = ex.rubric.map(() => undefined);
    const marks = outcomes.flatMap((o) => o.result.marks ?? []);
    const buf = new PixelBuffer(img.width, img.height);
    buf.data.set(img.data);
    const ui: QuestionUi = {
      zoomLarge: () => zoom.large, onZoom: (cb) => unsubs.push(zoom.subscribe(cb)),
      onKey: () => {}, submit: () => {},
    };
    const fig = pixelFigureEx(buf, ui, 384, (ctx, scale) => {
      if (scale < 2) return;
      ctx.lineWidth = 2;
      for (const m of marks) {
        ctx.strokeStyle = MARK_COLOUR[m.kind];
        ctx.beginPath();
        ctx.arc((m.x + 0.5) * scale, (m.y + 0.5) * scale, scale * 0.9, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
    const kinds = [...new Set(marks.map((m) => m.kind))];
    const rubricBox = ex.rubric.length ? el('div', {}, el('h3', {}, 'Self-review'),
      el('p', { class: 'note' }, 'Look at the image at 1× and at large zoom, then answer honestly.'),
      ...ex.rubric.map((q, i) => {
        const group = el('div', { class: 'rubric-row', role: 'group', 'aria-label': q }, el('span', {}, q), ' ');
        for (const [label, val] of [['Yes', true], ['No', false]] as const) {
          const b = el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => {
            rubric[i] = val;
            group.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          } }, label);
          group.append(b, ' ');
        }
        return group;
      })) : null;
    const feedback = el('textarea', { rows: 5, class: 'ex-feedback', 'aria-label': "Claude's feedback", placeholder: 'Paste Claude\'s feedback here to keep it with this attempt (optional)' }) as HTMLTextAreaElement;
    const status = el('p', { class: 'note', 'aria-live': 'polite' });
    const packet = (): string => reviewPacket({ exercise: ex, outcomes, rubric, imageFile: fileName });

    results.replaceChildren(
      el('p', { class: 'verdict' }, `${sum.passed === sum.total ? '✓' : '✗'} ${sum.passed} of ${sum.total} checks passed`, sum.skipped ? ` (${sum.skipped} skipped)` : ''),
      fig.root,
      el('div', { class: 'controls' }, el('button', { type: 'button', onclick: () => zoom.set(!zoom.large) }, 'Toggle zoom (1× / large)')),
      ...(kinds.length ? [el('p', { class: 'note' }, 'Circled: ', kinds.map((k) => MARK_NAME[k]).join(', '))] : []),
      el('ul', { class: 'check-list' }, ...outcomes.map((o) => el('li', { class: skipped(o) ? '' : o.result.pass ? 'right' : 'wrong' },
        el('strong', {}, `${skipped(o) ? '–' : o.result.pass ? '✓' : '✗'} ${describeCheck({ ...o.spec, grader: o.grader }, ex)}`),
        el('br'), o.result.messages.join(' ')))),
      ...(rubricBox ? [rubricBox] : []),
      el('h3', {}, 'Review and keep'),
      el('div', { class: 'controls' },
        el('button', { type: 'button', onclick: () => { void copyPacket(packet(), status, dataUrl, fileName); } }, 'Export review packet (copy + save PNG)'),
        el('button', { type: 'button', class: 'next-btn', onclick: () => { void save(); } }, 'Save attempt to my portfolio')),
      el('p', { class: 'note' }, 'Paste the copied text into a chat with Claude and attach the saved PNG.'),
      feedback, status);

    async function save(): Promise<void> {
      const at = new Date();
      const a: Attempt = { id: newAttemptId(at), exerciseId: ex.id, at: at.toISOString(), png: dataUrl, passed: sum.passed, total: sum.total, rubric, feedback: feedback.value.trim() };
      try { await attemptStore.put(a); status.textContent = 'Saved to your portfolio.'; await renderHistory(); } catch { status.textContent = 'Could not save: browser storage is unavailable.'; }
    }
  }

  async function renderHistory(): Promise<void> {
    let list: Attempt[] = [];
    try { list = await attemptStore.forExercise(ex.id); } catch { history.replaceChildren(el('p', { class: 'note' }, 'Attempts can\'t be stored in this browser.')); return; }
    passedBadge.hidden = !summariseAttempts(list).get(ex.id)?.passed;
    if (!list.length) { history.replaceChildren(el('p', { class: 'note' }, 'No saved attempts yet.')); return; }
    history.replaceChildren(el('div', { class: 'gallery' }, ...list.map((a) => {
      const img = el('img', { src: a.png, alt: `Attempt from ${a.at.slice(0, 10)}`, class: 'attempt-img' });
      return el('figure', {}, img,
        el('figcaption', {}, `${a.at.slice(0, 10)} · ${a.passed}/${a.total} checks`,
          ex.rubric.length ? el('details', {}, el('summary', {}, 'Self-review'), el('ul', {}, ...rubricLines(ex.rubric, a.rubric).map((l) => el('li', {}, l)))) : null,
          a.feedback ? el('details', {}, el('summary', {}, 'Feedback'), el('p', {}, a.feedback)) : null,
          el('button', { type: 'button', onclick: () => { void attemptStore.remove(a.id).then(renderHistory); } }, 'Delete')));
    })));
  }

  return () => { unsubs.forEach((u) => u()); editor?.destroy(); };
}

const skipped = (o: CheckOutcome): boolean => !!(o.result as { skipped?: boolean }).skipped;

async function decodeImage(file: File): Promise<PixelImage> {
  if (file.type && file.type !== 'image/png') throw new Error('Please export a PNG (File > Export in your editor, scale 1×).');
  // colorSpaceConversion none: keep the exact pixel values the editor wrote
  const bmp = await createImageBitmap(file, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas');
  c.width = bmp.width; c.height = bmp.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height);
  return { width: d.width, height: d.height, data: d.data };
}

const fileToDataUrl = (file: File): Promise<string> => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result));
  r.onerror = () => reject(r.error);
  r.readAsDataURL(file);
});

async function copyPacket(text: string, status: HTMLElement, dataUrl: string, fileName: string): Promise<void> {
  const a = el('a', { href: dataUrl, download: fileName.endsWith('.png') ? fileName : `${fileName}.png` });
  document.body.append(a); a.click(); a.remove();
  try { await navigator.clipboard.writeText(text); status.textContent = 'Review packet copied. The PNG was saved to your downloads.'; } catch {
    status.replaceChildren('Could not copy automatically. Select and copy this text: ', el('pre', {}, text));
  }
}
