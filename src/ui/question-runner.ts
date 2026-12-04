import { questionTypes, type QuestionUi, type QuestionView } from '../core/registry';
import type { QuestionInstance } from '../core/types';
import { debug } from './debug';
import { el, inline } from './dom';
import { ZOOM_LEVELS, zoom } from './zoom-state';

export interface QuestionOutcome {
  correct: boolean;
  chosen: unknown;
  hintUsed: boolean;
  ms: number;
}

export interface RunOptions {
  /** e.g. "Question 3 of 10". */
  progressLabel?: string;
  nextLabel?: string;
  /** False where nothing is scored (Practice, the lesson quiz): the hint then does not warn about the score. Default true. */
  scored?: boolean;
  /** Abort when the view goes away: listeners are removed and the promise never settles. */
  signal?: AbortSignal;
  /** Offer "Try again (R)" after an answer: the same question, built afresh. The first answer is still the one returned. Default true. */
  retry?: boolean;
}

/**
 * Shows one question: prompt, the type's own UI, hint (H), zoom levels (Z / Shift+Z), then a feedback panel
 * with the explanation. Enter moves on; R (Try again) rebuilds the same question for another go. Resolves when the
 * learner presses Next, always with the FIRST answer, so a retry never changes a score or the schedule.
 */
export function runQuestion(host: HTMLElement, q: QuestionInstance, opts: RunOptions = {}): Promise<QuestionOutcome> {
  const def = questionTypes.get(q.type);
  return new Promise((resolve) => {
    const started = performance.now();
    let answered = false, finished = false, hintUsed = false;
    let view: QuestionView | undefined;
    let result: { correct: boolean; chosen: unknown } | undefined; // the first answer: the one that counts
    let attempt = 1;
    let greyOn = false; // 'Show in grey': the grayscale test as a button
    let zoomCbs: (() => void)[] = [];
    let keyCbs: ((e: KeyboardEvent) => boolean)[] = [];
    const unsubZoom = zoom.subscribe(() => zoomCbs.forEach((cb) => cb()));

    const ui: QuestionUi = {
      zoomLarge: () => zoom.large,
      zoomFactor: () => zoom.factor,
      grey: () => greyOn,
      onZoom: (cb) => { zoomCbs.push(cb); },
      onKey: (cb) => { keyCbs.push(cb); },
      submit(chosen) {
        if (answered) return;
        answered = true;
        const correct = def.check(q, chosen);
        result ??= { correct, chosen };
        view?.reveal(chosen, correct);
        if (q.greyAid) toggleGrey(true); // after the answer the grey view is free: look at why
        showFeedback(correct, chosen);
      },
    };

    // Zoom: one button per level; Z steps forward, Shift+Z back. 1x is game scale.
    const levelBtns = ZOOM_LEVELS.map((z) => el('button', {
      type: 'button', class: 'tool-btn zoom-btn', 'data-zoom': z.id,
      title: z.id === '1x' ? 'Game scale: the size the player sees' : `Draw pictures ${z.label.toLowerCase()}`,
      onclick: () => zoom.setLevel(z.id),
    }, z.label));
    const zoomBtn = el('div', { class: 'zoom-group', role: 'group', 'aria-label': 'Zoom (Z)' }, el('span', { class: 'zoom-label' }, 'Zoom (Z):'), ...levelBtns);
    const syncZoomBtn = (): void => {
      levelBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.zoom === zoom.level)));
    };
    syncZoomBtn();
    zoomCbs.push(syncZoomBtn);

    const hintBox = el('p', { class: 'hint', hidden: true, role: 'note' });
    const hintBtn = q.hint
      ? el('button', { type: 'button', class: 'tool-btn', title: 'A nudge about how to look at it, not the answer', onclick: () => showHint() }, 'Show hint (H)')
      : null;
    const showHint = (): void => {
      if (!q.hint || answered || hintUsed) return;
      hintUsed = true;
      hintBox.hidden = false;
      hintBox.replaceChildren(el('strong', {}, 'Hint: '), ...inline(q.hint), opts.scored === false ? '' : ' (a hint lowers your score)');
      if (hintBtn) hintBtn.disabled = true;
    };

    const greyBtn = q.greyAid
      ? el('button', { type: 'button', class: 'tool-btn', 'aria-pressed': 'false', title: 'Redraw every picture in grey: the grayscale test', onclick: () => toggleGrey() }, 'Show in grey (G)')
      : null;
    function toggleGrey(force?: boolean): void {
      const to = force ?? !greyOn;
      if (to === greyOn) return;
      greyOn = to;
      if (greyOn && !answered && !hintUsed) { // looking at the grey before answering counts as a hint
        hintUsed = true;
        hintBox.hidden = false;
        hintBox.replaceChildren(el('strong', {}, 'Grey view on. '), opts.scored === false ? '' : '(this counts as a hint and lowers your score)');
        if (hintBtn) hintBtn.disabled = true;
      }
      greyBtn?.setAttribute('aria-pressed', String(greyOn));
      if (greyBtn) greyBtn.textContent = greyOn ? 'Show in colour (G)' : 'Show in grey (G)';
      zoomCbs.forEach((cb) => cb()); // pictures redraw through the same callbacks as a zoom change
    }

    const feedback = el('div', { class: 'feedback', 'aria-live': 'polite' });
    const body = el('div', { class: 'q-body' });
    const next = el('button', { type: 'button', class: 'next-btn', onclick: () => finish() }, opts.nextLabel ?? 'Next (Enter)');
    const canRetry = opts.retry !== false;
    const again = el('button', { type: 'button', class: 'tool-btn retry-btn', title: 'Answer the same question again', onclick: () => retry() }, 'Try again (R)');
    const attemptTag = el('span', { class: 'attempt-tag', hidden: true });

    function showFeedback(correct: boolean, chosen: unknown): void {
      const lines: Node[] = [
        el('p', { class: 'verdict' }, correct ? '✓ Correct' : '✗ Not quite'),
        el('p', {}, ...inline(q.explain.correct)),
      ];
      // For each wrong pick (several in a multi-select, or a clicked area) show why that pick is wrong.
      const right = new Set((Array.isArray(q.answer) ? q.answer : [q.answer]).map(String));
      const keys = def.choiceKeys ? def.choiceKeys(q, chosen) : (Array.isArray(chosen) ? chosen : [chosen]).map(String).filter((id) => !right.has(id));
      const whys = correct ? [] : [...new Set(keys)].flatMap((id) => (q.explain.perOption?.[id] ? [q.explain.perOption[id]!] : []));
      whys.forEach((why, i) => lines.splice(1 + i, 0, el('p', { class: 'why-wrong' }, el('strong', {}, 'Your pick: '), ...inline(why))));
      if (q.explain.lessonRef) {
        lines.push(el('p', {}, el('a', { class: 'theory-link', href: `#/lesson/${q.explain.lessonRef}` }, 'Show me the theory')));
      }
      if (debug.on) {
        lines.push(el('pre', { class: 'debug' }, `${q.id}\n${JSON.stringify(q.provenance)}`));
      }
      if (attempt > 1 && opts.scored !== false) lines.push(el('p', { class: 'note' }, 'This was a retry: your first answer is the one that counts.'));
      feedback.className = `feedback ${correct ? 'is-right' : 'is-wrong'}`;
      feedback.replaceChildren(...lines, el('div', { class: 'controls feedback-actions' }, next, canRetry ? again : null));
      next.focus();
    }

    /** The same question again, built from scratch (same seed, so the same picture and options). */
    function retry(): void {
      if (!canRetry || !answered || finished) return;
      attempt++;
      answered = false;
      zoomCbs = [syncZoomBtn];
      keyCbs = [];
      greyOn = false; greyBtn?.setAttribute('aria-pressed', 'false'); if (greyBtn) greyBtn.textContent = 'Show in grey (G)';
      feedback.className = 'feedback';
      feedback.replaceChildren();
      attemptTag.hidden = false;
      attemptTag.textContent = `Try ${attempt}`;
      body.replaceChildren();
      view = def.mount(body, q, ui);
      (body.querySelector('button, canvas[tabindex]') as HTMLElement | null)?.focus();
    }

    function cleanup(): void {
      document.removeEventListener('keydown', onKey);
      unsubZoom();
    }

    function finish(): void {
      if (finished || !answered || !result) return;
      finished = true;
      cleanup();
      resolve({ ...result, hintUsed, ms: Math.round(performance.now() - started) });
    }

    function onKey(e: KeyboardEvent): void {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'z') { zoom.step(e.shiftKey ? -1 : 1); e.preventDefault(); return; }
      if (k === 'h') { showHint(); e.preventDefault(); return; }
      if (k === 'g' && q.greyAid) { toggleGrey(); e.preventDefault(); return; }
      if (k === 'enter' && answered) { e.preventDefault(); finish(); return; }
      if (k === 'r' && answered && canRetry) { e.preventDefault(); retry(); return; }
      if (!answered) for (const cb of keyCbs) if (cb(e)) { e.preventDefault(); return; }
    }
    document.addEventListener('keydown', onKey);
    opts.signal?.addEventListener('abort', () => { finished = true; cleanup(); });

    host.replaceChildren(el('section', { class: 'question', 'aria-label': 'Question' },
      el('div', { class: 'q-meta' },
        opts.progressLabel ? el('span', {}, opts.progressLabel) : null,
        el('span', {}, `Difficulty ${q.difficulty}/5`),
        el('span', {}, q.skill.slice(0, 2).join(', ')),
        attemptTag),
      el('p', { class: 'prompt' }, ...inline(q.prompt)),
      el('div', { class: 'tools' }, zoomBtn, hintBtn, greyBtn),
      hintBox, body, feedback));
    view = def.mount(body, q, ui);
    zoomBtn.hidden = !body.querySelector('canvas'); // zoom only matters when the question shows pixels
  });
}
